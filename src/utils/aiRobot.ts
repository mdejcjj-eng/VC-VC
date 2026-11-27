import { CategoryType } from '../types';

export interface PaymentPhotoAnalysis {
  isBkashScreenshot: boolean;
  detectedTrxId?: string;
  detectedAmount?: number;
  detectedNumber?: string;
  matchesClaim: boolean;
  confidence?: string;
  summaryBn: string;
}

export interface SupportPhotoAnalysis {
  detectedTopic: string;
  replyBn: string;
  adminSummaryBn: string;
}

export interface ThumbnailPhotoAnalysis {
  title: string;
  subtitle: string;
  badge: string;
  category: CategoryType;
  summaryBn: string;
}

export interface RobotApiResponse<T> {
  ok: boolean;
  aiUsed: boolean;
  needsApiKey?: boolean;
  error?: string;
  result?: T;
}

const VALID_CATEGORIES: CategoryType[] = ['TOP-UP', 'SUBSCRIPTION', 'PANEL', 'TOOLS'];

export async function analyzeSupportPhoto(params: {
  imageDataUrl: string;
  userText: string;
  bkashNumber: string;
  whatsappNumber: string;
}): Promise<RobotApiResponse<SupportPhotoAnalysis>> {
  try {
    const res = await fetch('/api/robot/analyze-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'support',
        ...params,
      }),
    });
    const data = (await res.json()) as RobotApiResponse<SupportPhotoAnalysis>;
    return data;
  } catch (err) {
    return {
      ok: false,
      aiUsed: false,
      error: err instanceof Error ? err.message : 'সার্ভারে সংযোগ করা যায়নি',
    };
  }
}

export async function analyzePaymentPhoto(params: {
  imageDataUrl: string;
  expectedAmount?: number;
  expectedTrxId?: string;
  bkashNumber: string;
  userText?: string;
}): Promise<RobotApiResponse<PaymentPhotoAnalysis>> {
  try {
    const res = await fetch('/api/robot/analyze-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'payment',
        ...params,
      }),
    });
    const data = (await res.json()) as RobotApiResponse<PaymentPhotoAnalysis>;
    return data;
  } catch (err) {
    return {
      ok: false,
      aiUsed: false,
      error: err instanceof Error ? err.message : 'সার্ভারে সংযোগ করা যায়নি',
    };
  }
}

export async function analyzeThumbnailPhoto(params: {
  imageDataUrl: string;
}): Promise<RobotApiResponse<ThumbnailPhotoAnalysis>> {
  try {
    const res = await fetch('/api/robot/analyze-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'thumbnail',
        ...params,
      }),
    });
    const data = (await res.json()) as RobotApiResponse<ThumbnailPhotoAnalysis>;
    if (data.ok && data.result) {
      const cat = String(data.result.category || '').toUpperCase() as CategoryType;
      data.result.category = VALID_CATEGORIES.includes(cat) ? cat : 'TOOLS';
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      aiUsed: false,
      error: err instanceof Error ? err.message : 'সার্ভারে সংযোগ করা যায়নি',
    };
  }
}
