import ExpoModulesCore
import Foundation
import StoreKit
import os

public class PracticePalStoreKitModule: Module {
  private static let productId = "com.practicepal.baseball.monthly"
  private static let logger = Logger(subsystem: "com.practicepal.baseball", category: "StoreKit")
  private var updates: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("PracticePalStoreKit")
    Events("onEntitlementsChanged")

    OnCreate {
      self.updates = Task { [weak self] in
        for await result in Transaction.updates {
          guard !Task.isCancelled else { return }
          if case .verified(let transaction) = result,
             transaction.productID == Self.productId {
            Self.logger.notice("Received verified StoreKit transaction update")
            self?.sendEvent("onEntitlementsChanged", [:])
            await transaction.finish()
          }
        }
      }
    }
    OnDestroy {
      self.updates?.cancel()
      self.updates = nil
    }

    AsyncFunction("getEntitlement") { () async -> Bool in
      Self.logger.notice("Checking verified membership")
      let active = await Self.hasEntitlement()
      Self.logger.notice("Membership check completed: \(active)")
      return active
    }
    AsyncFunction("getProduct") { () async throws -> [String: Any] in
      let product = try await Self.loadProduct()
      guard let subscription = product.subscription else { throw BillingError.unavailable }
      let eligible = await subscription.isEligibleForIntroOffer
      let trial = subscription.introductoryOffer
      // Only present the exact advertised offer if the live product is eligible.
      let hasWeekTrial = eligible && trial?.paymentMode == .freeTrial &&
        ((trial?.period.unit == .week && trial?.period.value == 1) ||
         (trial?.period.unit == .day && trial?.period.value == 7)) && trial?.periodCount == 1
      return ["displayPrice": product.displayPrice, "weeklyTrialEligible": hasWeekTrial]
    }
    AsyncFunction("purchase") { () async throws -> String in
      Self.logger.notice("Beginning membership purchase")
      let product = try await Self.loadProduct()
      // Apple's confirmation UI must run on the main actor.
      return try await Self.purchaseProduct(product)
    }
    AsyncFunction("restore") { () async throws -> Bool in
      Self.logger.notice("Beginning purchase restoration")
      try await AppStore.sync()
      return await Self.hasEntitlement()
    }
  }

  private static func loadProduct() async throws -> Product {
    guard let product = try await Product.products(for: [productId]).first,
          let subscription = product.subscription,
          subscription.subscriptionPeriod.unit == .month,
          subscription.subscriptionPeriod.value == 1 else { throw BillingError.unavailable }
    return product
  }

  private static func hasEntitlement() async -> Bool {
    // This app has one auto-renewing subscription. A verified, non-revoked
    // latest transaction with an unexpired term is sufficient for access.
    // If the latest term has expired, check currentEntitlements for Apple
    // billing grace period rather than treating expired history as active.
    // No locally persisted trial date or client override.
    guard let latest = await Transaction.latest(for: productId) else { return false }
    guard case .verified(let transaction) = latest,
          transaction.productID == productId,
          transaction.productType == .autoRenewable,
          transaction.revocationDate == nil, !transaction.isUpgraded else { return false }
    if let expires = transaction.expirationDate, expires > Date() { return true }
    for await result in Transaction.currentEntitlements {
      if case .verified(let transaction) = result,
         transaction.productID == productId,
         transaction.revocationDate == nil,
         !transaction.isUpgraded {
        return true
      }
    }
    return false
  }

  @MainActor
  private static func purchaseProduct(_ product: Product) async throws -> String {
    switch try await product.purchase() {
    case .success(let verification):
      guard case .verified(let transaction) = verification,
            transaction.productID == productId else { throw BillingError.unverified }
      guard transaction.productType == .autoRenewable,
            transaction.revocationDate == nil, !transaction.isUpgraded,
            let expires = transaction.expirationDate, expires > Date() else {
        return "pending"
      }
      // The purchase itself delivered a verified active subscription. Do not
      // block delivery on a second entitlement lookup or transaction finish.
      // The verified transaction remains in StoreKit history and updates.
      Self.logger.notice("Purchase returned a verified active subscription")
      Task { await transaction.finish() }
      return "active"
    case .pending: Self.logger.notice("StoreKit purchase pending"); return "pending"
    case .userCancelled: Self.logger.notice("StoreKit purchase cancelled"); return "cancelled"
    @unknown default: throw BillingError.unavailable
    }
  }

  private enum BillingError: Error {
    case unavailable, unverified
  }
}
