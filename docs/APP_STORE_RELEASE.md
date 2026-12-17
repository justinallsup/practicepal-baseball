# PracticePal Baseball — iOS subscription release

## Owner decisions

- iOS paid membership only; the existing web and Android experience remain free.
- United States monthly subscription price: USD 4.99.
- A one-week free introductory offer for customers eligible under Apple rules.
- No annual SKU, permanent free tier, locally generated trial, or external payment link.
- App name: PracticePal Baseball (subject to availability); bundle ID: com.practicepal.baseball; App Store Connect SKU: practicepal-baseball-ios.
- App Store Connect team: MZBQT4J8X2.
- Subscription group reference name: PracticePal Plus.
- Product ID: com.practicepal.baseball.monthly
- Subscription reference name: PracticePal Plus Monthly.
- English (U.S.) subscription display name: PracticePal Plus Monthly.
- Description: Guided drills, practice tracking, progress and family rewards.

## App Store Connect (requires authenticated account holder)

1. Register the app identifier com.practicepal.baseball on Apple Developer if it is not already registered. In App Store Connect > Apps, create the iOS app using that identifier, the display name and SKU above. Do not create a duplicate existing app.
2. In Business, the owner signs the current Paid Apps Agreement and completes tax/banking requirements. Do not put credentials or bank data in git.
3. Under the new app's Monetization > Subscriptions, create PracticePal Plus, then its monthly subscription using the exact product ID above. Select 1 month duration, USD 4.99 U.S. base price and appropriate tax category/territories. Add a free introductory offer of one week, for eligible new subscribers. Apple applies storefront conversion, eligibility and billing; the iOS paywall receives actual price from StoreKit.
4. Set the app's age-rating questionnaire, app privacy disclosures, availability, support URL, privacy URL (https://baseballpracticepal.com/privacy), and standard Apple EULA. The app is parent-directed with locally stored player records; reassess the age rating and any Kids Category implications based on the actual submitted app and external coaching links. Do not claim a kids-category designation without reviewing requirements.
5. Upload an iOS production build using Expo EAS, once authorized. Run from the repository (do not paste Apple/Expo passwords, private keys or codes into chat or git):
   - npx eas-cli login
   - npx eas-cli init (link an existing project if it exists; otherwise create one)
   - npx eas-cli build --platform ios --profile production
   - npx eas-cli submit --platform ios --profile production
   Use the verified team and app. Apple's App Store Connect API key, if needed, should be created directly in Apple and configured in Expo credentials, not stored in this repository.
6. In TestFlight purchase sandbox: test fresh eligible account, ineligible account, success, canceled payment, pending Ask to Buy, restore, expiration, renewal, refund/revocation, app restart, background/foreground, airplane mode, external links gated by adult check, and local data export/delete after expiry. Verify non-iOS web remains free. Check App Store paywall price/duration/trial and restore flows on a real iPhone.
7. Supply App Store screenshots, support URL/contact, description, keywords, and App Review notes (parent setup then membership). Include app binary and first subscription together for review. Select manual release until the owner has verified the store listing and actual subscription configuration.

## Submission notes

PracticePal uses native StoreKit 2 verified current entitlements; it does not grant access based on a local timer or a local storage flag. No third-party payment SDK or server is necessary for the current on-device-only app. An expired user can still export/delete records in the parent-gated data screen. App Store subscription management and purchase restoration are available from the parent membership screen.

A successful JavaScript/native-export job is not a signed iOS build, App Store sandbox validation, or Apple approval. The unsigned iOS simulator build and real-device TestFlight tests must be separately completed.
