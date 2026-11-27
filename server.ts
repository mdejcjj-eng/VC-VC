import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import type { GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrlImage(dataUrl: string): { mimeType: string; base64Data: string } | null {
  if (typeof dataUrl !== 'string') return null;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return {
    mimeType: match[1],
    base64Data: match[2],
  };
}

interface AnalyzePhotoBody {
  mode?: 'support' | 'payment' | 'thumbnail';
  imageDataUrl?: string;
  userText?: string;
  expectedAmount?: number;
  expectedTrxId?: string;
  bkashNumber?: string;
  whatsappNumber?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/robot/status', (_req: Request, res: Response) => {
    const ai = getGeminiClient();
    res.json({
      aiConnected: Boolean(ai),
      model: 'gemini-4-hydrogen',
    });
  });

  app.post('/api/robot/analyze-photo', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as AnalyzePhotoBody;
    const mode = body.mode ?? 'support';
    const imagePartData = body.imageDataUrl ? parseDataUrlImage(body.imageDataUrl) : null;

    if (!imagePartData) {
      res.status(400).json({
        ok: false,
        aiUsed: false,
        error: 'সঠিক ফটো (Base64 ইমেজ) পাওয়া যায়নি।',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        aiUsed: false,
        needsApiKey: true,
        error: 'সার্ভারে GEMINI_API_KEY যুক্ত না থাকায় AI রোবট ফটো বিশ্লেষণ করতে পারেনি।',
      });
      return;
    }

    try {
      const imagePart = {
        inlineData: {
          mimeType: imagePartData.mimeType,
          data: imagePartData.base64Data,
        },
      };

      if (mode === 'payment') {
        const expectedAmount = Number(body.expectedAmount) || 0;
        const expectedTrxId = String(body.expectedTrxId || '').trim().toUpperCase();
        const bkashNumber = String(body.bkashNumber || '01729766134');

        const prompt = `You are an automated bKash payment screenshot verification AI robot for বিডি ইয়াসিন ৯৯.
Examine this payment screenshot carefully.
Merchant bKash Number: ${bkashNumber}
Expected TrxID: ${expectedTrxId || 'Unknown'}
Expected Amount (BDT): ${expectedAmount || 'Unknown'}
Customer Note: ${String(body.userText || '')}

Extract the visible TrxID, amount in BDT, sender/receiver number, and verify whether this is a valid bKash payment matching the expected TrxID and amount.
Write the summaryBn in concise, natural Bengali.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: [imagePart, { text: prompt }] },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isBkashScreenshot: { type: Type.BOOLEAN },
                detectedTrxId: { type: Type.STRING },
                detectedAmount: { type: Type.NUMBER },
                detectedNumber: { type: Type.STRING },
                matchesClaim: { type: Type.BOOLEAN },
                confidence: { type: Type.STRING },
                summaryBn: { type: Type.STRING },
              },
              required: ['isBkashScreenshot', 'matchesClaim', 'summaryBn'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}') as Record<string, unknown>;
        res.json({
          ok: true,
          aiUsed: true,
          mode,
          result: parsed,
        });
        return;
      }

      if (mode === 'thumbnail') {
        const prompt = `You are a digital marketplace catalog AI robot for বিডি ইয়াসিন ৯৯.
Look at this app/game/subscription thumbnail image and extract clean product card metadata.
Rules:
- title: Short, clean app or panel name visible in the image (e.g., "PHANTOM ANDROID & iOS", "Free Fire Diamond", "Netflix 4K", "DRIP WIRE EXTERNAL"). Never return random numeric filenames.
- subtitle: Short 2-4 word subtitle describing the edition/pack.
- badge: Short 1-2 word uppercase badge such as "INSTANT", "HOT", "PREMIUM", "VIP", or "MUSIC APP".
- category: Must be strictly one of "TOP-UP", "SUBSCRIPTION", "PANEL", "TOOLS".
- summaryBn: 1 short Bengali sentence explaining what the AI saw in the thumbnail.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: [imagePart, { text: prompt }] },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                subtitle: { type: Type.STRING },
                badge: { type: Type.STRING },
                category: { type: Type.STRING },
                summaryBn: { type: Type.STRING },
              },
              required: ['title', 'subtitle', 'badge', 'category', 'summaryBn'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{}') as Record<string, unknown>;
        res.json({
          ok: true,
          aiUsed: true,
          mode,
          result: parsed,
        });
        return;
      }

      // Default: 'support' photo analysis & Bengali auto-reply
      const bkashNumber = String(body.bkashNumber || '01729766134');
      const whatsappNumber = String(body.whatsappNumber || '01729766134');
      const userText = String(body.userText || 'সমস্যার ফটো পাঠানো হয়েছে।');

      const prompt = `You are the AI Support Robot for বিডি ইয়াসিন ৯৯ (Bangladesh digital store).
A customer uploaded this screenshot/photo with message: "${userText}".
Store info:
- bKash Send Money Number: ${bkashNumber}
- WhatsApp Support Number: ${whatsappNumber}

Carefully inspect the photo (error screens, bKash receipts, pending orders, setup screens, login issues, etc.).
Reply in helpful, polite, clear Bengali (3-4 sentences max) explaining:
1. What you detected in the photo.
2. Exact step-by-step solution for the customer.
3. Also suggest WhatsApp (${whatsappNumber}) if manual admin approval is needed.
Also provide a short 1-line adminSummaryBn for the store owner.`;

      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: [imagePart, { text: prompt }] },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detectedTopic: { type: Type.STRING },
              replyBn: { type: Type.STRING },
              adminSummaryBn: { type: Type.STRING },
            },
            required: ['detectedTopic', 'replyBn', 'adminSummaryBn'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as Record<string, unknown>;
      res.json({
        ok: true,
        aiUsed: true,
        mode: 'support',
        result: parsed,
      });
    } catch (error) {
      const rawMsg = error instanceof Error ? error.message : String(error || 'AI error');
      const statusProp =
        typeof error === 'object' && error !== null && 'status' in error
          ? Number((error as { status?: unknown }).status)
          : undefined;
      console.error(
        `[Gemini Vision Error] mode=${mode} status=${statusProp ?? 'unknown'} msg=${rawMsg.slice(0, 220)}`
      );

      const isAuthErr =
        statusProp === 401 ||
        statusProp === 403 ||
        rawMsg.includes('API key not valid') ||
        rawMsg.includes('API_KEY_INVALID') ||
        rawMsg.includes('PERMISSION_DENIED') ||
        rawMsg.includes('UNAUTHENTICATED') ||
        rawMsg.includes('ACCESS_TOKEN_TYPE_UNSUPPORTED') ||
        rawMsg.includes('401') ||
        rawMsg.includes('403');

      if (isAuthErr) {
        res.status(statusProp === 400 || statusProp === 401 ? statusProp : 403).json({
          ok: false,
          aiUsed: false,
          needsApiKey: true,
          error:
            'AI ফটো-রিডার চালাতে Settings > Secrets প্যানেলে আপনার ভ্যালিড Gemini API Key চেক বা আপডেট করুন।',
        });
        return;
      }

      if (statusProp === 429 || rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
        res.status(429).json({
          ok: false,
          aiUsed: false,
          error:
            'Gemini API কোটা সীমা পূর্ণ হয়েছে (429)। কিছুক্ষণ পর চেষ্টা করুন অথবা Settings > Secrets-এ বিলিং-যুক্ত API Key ব্যবহার করুন।',
        });
        return;
      }

      if (statusProp === 404 || rawMsg.includes('NOT_FOUND')) {
        res.status(404).json({
          ok: false,
          aiUsed: false,
          error: 'AI মডেল পাওয়া যায়নি (404)। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
        });
        return;
      }

      res.status(500).json({
        ok: false,
        aiUsed: false,
        error: 'AI রোবট ছবি বিশ্লেষণ করতে পারেনি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
