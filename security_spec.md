# Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. **Product Catalog (`products/{productId}`)**:
   - Anyone (unauthenticated or signed in) can read (`get`/`list`) products.
   - Only verified admin (`request.auth.token.email_verified == true && request.auth.token.email.lower() == 'sidiqovismoil202@gmail.com'`) can create, update, or delete products.
   - `category` must strictly be `'koylak'` or `'kurtka'`.
   - `sizes` must strictly belong to `['S','M','L','XL','XXL','XXXL']` for `'koylak'` or `['46','48','50','52','54','56']` for `'kurtka'`, with max 6 items.
   - `price` must be an integer between `1000` and `100000000`.
   - `imageData` must be a bundled `/src/assets/images/...` path or a base64 `data:image/(jpeg|jpg|png|webp);base64,...` string up to 450,000 chars.
   - `createdAt` is immutable and equals `request.time` on create; `updatedAt` equals `request.time` on create and update; `updatedBy == request.auth.uid`.

2. **Customer Orders (`orders/{orderId}`)**:
   - Contains PII (`customerName`, `customerPhone`, `customerAddress`).
   - Unauthenticated guests can ONLY `create` a new order with `status == 'yangi'`, `paymentMethod == 'naqd'`, and server timestamps.
   - Non-admin users (including signed-in non-admin Google accounts) are strictly denied `get`, `list`, `update`, and `delete`.
   - Only verified admin can `get`, `list`, `update` (`status` and `updatedAt` only), and `delete` orders.
   - `items` must contain 1..20 items; `totalAmount` must be an integer between `1000` and `2000000000`.

3. **EmailJS Settings (`settings/emailjs`)**:
   - Only single document `emailjs` is allowed `get` (no `list`, no `delete`) so checkout can read public EmailJS identifiers.
   - Only verified admin can create/update `settings/emailjs` with strict string length bounds (`<= 120`).

## 2. The "Dirty Dozen" Payloads (Must All Return `PERMISSION_DENIED`)
1. **Non-admin product create**: Signed-in `stranger@gmail.com` attempts `create /products/prod_1`.
2. **Unverified admin email spoofing**: Signed-in `sidiqovismoil202@gmail.com` with `email_verified: false` attempts `create /products/prod_1`.
3. **Ghost/shadow field on product create**: Verified admin sends extra field `isAdmin: true` in `/products/prod_1`.
4. **Mismatched category & sizes**: Verified admin creates `'koylak'` with jacket sizes `['48', '50']`.
5. **XSS imageData URI**: Verified admin sets `imageData: "javascript:alert(1)"`.
6. **Non-admin product delete**: Signed-in `stranger@gmail.com` attempts `delete /products/prod_1`.
7. **Guest reading orders**: Unauthenticated user attempts `get /orders/ord_1` or `list /orders`.
8. **Signed-in stranger reading orders**: `stranger@gmail.com` attempts `list /orders` or `get /orders/ord_1`.
9. **Guest creating pre-confirmed order**: Unauthenticated user attempts `create /orders/ord_1` with `status: "yetkazildi"`.
10. **Guest updating order status**: Unauthenticated user attempts `update /orders/ord_1` with `status: "tasdiqlandi"`.
11. **ID poisoning attack**: Unauthenticated user attempts `create /orders/` with invalid doc ID (`"../../evil id!"` or >128 chars).
12. **Client-forged timestamp on order**: Guest creates order with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
