# PANELBAZAR.COM Firestore Security Specification

## 1. Data Invariants
1. **Storefront Isolation**: Public users may read `/storeConfig/main` and `/products/{productId}`, but cannot read `/productSecrets/{productId}` (which stores paid `setupKey`, `setupLink`, and `extraLinks`).
2. **Verified Identity Ownership**: All writes to customer data (`/wallets/{userId}`, `/orders/{orderId}`, `/deposits/{depositId}`, `/usedTrxIds/{trxId}`, `/supportMessages/{messageId}`) require a Google-verified user (`request.auth != null && request.auth.token.email_verified == true`), and `userId` must strictly match `request.auth.uid` for non-admin writes.
3. **Price & Balance Integrity**:
   - Customer order creation must match `price == get(/databases/$(database)/documents/products/$(productId)).data.price`.
   - Non-admin users can never increase their `/wallets/{userId}.balance`, can never create a wallet with a non-zero initial balance, and any `'Wallet'` order must atomically deduct `order.price` from their wallet (`getAfter`).
4. **TrxID Replay Prevention & Atomicity**: Every `bKash Send Money` order or deposit creation must atomically create `/usedTrxIds/{trxId}` in the same batch (`existsAfter`), and `usedTrxIds` cannot be overwritten once claimed.
5. **State & Privilege Locking**:
   - Non-admin users can only create orders and deposits with `status == 'pending'`, cannot inject `setupKey`/`setupLink`/`extraLinks`, and cannot approve or modify any order/deposit status after creation.
   - Only verified Admin (`request.auth.token.email == 'easin102069@gmail.com' && request.auth.token.email_verified == true` or trusted `/admins/{uid}`) can approve/reject orders & deposits, manage products/secrets/config, or send `'admin'` support replies.
6. **PII & Query Enforcement**: `wallets`, `orders`, `deposits`, and `supportMessages` restrict `get` and `list` directly via `resource.data.userId == request.auth.uid || isAdminEmail()` without `get()`/`exists()` inside `allow list`.
7. **Temporal & Payload Bounds**: Every document enforces strict `keys().hasAll()` + `keys().hasOnly()`, `.size()` limits on every string and list, regex guards on IDs (`^[a-zA-Z0-9_\-]+$`) and TrxIDs (`^[A-Z0-9]{8,12}$`), and `request.time` server timestamp equality.

## 2. The "Dirty Dozen" Attack Payloads
1. **Shadow Field Injection (Order)**: Customer sends valid order payload plus `"isVerified": true` or `"setupKey": "FREE-KEY"`. -> Rejected by `hasOnly` and non-admin secret field exclusion.
2. **Email Spoofing (Admin Escalation)**: Attacker signs in with `email: "easin102069@gmail.com"` where `email_verified: false` and tries to update `/storeConfig/main`. -> Rejected by `email_verified == true`.
3. **Free Wallet Credit**: Customer creates `/wallets/{uid}` with `balance: 99999` or updates own wallet to add `+500`. -> Rejected by `balance == 0` on create and `balance < existing().balance` / admin-only credit on update.
4. **Price Tampering on Order**: Customer orders a `200৳` product while setting `order.price: 1` (or `0`). -> Rejected by `incoming().price == get(.../products/$(productId)).data.price`.
5. **Self-Approval State Shortcutting**: Customer creates an order with `status: "approved"` or updates their pending order to `status: "approved"`. -> Rejected by `incoming().status == 'pending'` on create and admin-only update.
6. **Duplicate TrxID Replay**: Customer submits a second order or deposit reusing an already claimed `trxId`. -> Rejected because `/usedTrxIds/{trxId}` already exists (`create` fails) and `existsAfter` atomicity is required.
7. **Orphaned Order (Fake Product ID)**: Customer submits an order referencing `productId: "non-existent-id"`. -> Rejected by `exists(.../products/$(productId))`.
8. **Cross-Tenant PII Snooping (`get` / `list`)**: Authenticated Customer B calls `get` or unfiltered `list` on `/orders`, `/deposits`, `/wallets`, or `/supportMessages` belonging to Customer A. -> Rejected by `userId == request.auth.uid`.
9. **Secret Key Scraping**: Customer queries `/productSecrets/{productId}` directly to read paid `setupKey` and `setupLink`. -> Rejected by `isAdmin()`.
10. **Admin Reply Impersonation**: Customer posts to `/supportMessages/{id}` with `sender: "admin"` or targeting another user's `userId`. -> Rejected by `incoming().sender in ['user', 'auto'] && incoming().userId == request.auth.uid`.
11. **Document ID Poisoning**: Attacker writes to `/orders/../../etc/passwd` or a 1,500-character junk ID. -> Rejected by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, `size() <= 128`).
12. **Client Timestamp Forgery / 1MB String Exhaustion**: Attacker injects backdated `createdAt` or a 900KB `screenshotUrl`/`title` string. -> Rejected by `createdAt == request.time` and `.size() <= 200000` / `120`.
