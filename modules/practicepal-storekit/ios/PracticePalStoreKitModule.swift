import ExpoModulesCore
import Foundation
import StoreKit
import os

public class PracticePalStoreKitModule: Module {
  private static let productId = "com.practicepal.baseball.monthly"
  private static let logger = Logger(subsystem: "com.practicepal.baseball", category: "StoreKit")
  private var updates: Task<Void, Never>?
  private static let catalog = ProductCatalog()

  // Reuse the exact StoreKit product retrieved for the displayed offer; don't
  // perform a redundant catalog request during the purchase button action.
  private actor ProductCatalog {
    private var displayed: Product?
    func remember(_ product: Product) { displayed = product }
    func current() -> Product? { displayed }
  }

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
      Self.logger.notice("Loading product for membership display")
      let product = try await Self.loadProduct()
      await Self.catalog.remember(product)
      Self.logger.notice("Product lookup for display completed")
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
      let product: Product
      if let displayed = await Self.catalog.current() {
        Self.logger.notice("Using the displayed StoreKit product")
        product = displayed
      } else {
        Self.logger.notice("No displayed product; retrieving StoreKit product")
        product = try await Self.loadProduct()
      }
      Self.logger.notice("Product ready; calling Apple confirmation")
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
    // Ask only for the entitlement of our one product. An Apple-verified
    // current entitlement includes subscribed and billing-grace states, and
    // excludes expired/revoked purchases. Historical purchases alone grant no access.
    Self.logger.notice("Requesting current entitlement for membership product")
    guard let latest = await Transaction.currentEntitlement(for: productId) else {
      Self.logger.notice("StoreKit reports no current membership entitlement")
      return false
    }
    guard case .verified(let transaction) = latest,
          transaction.productID == productId,
          transaction.productType == .autoRenewable,
          transaction.revocationDate == nil, !transaction.isUpgraded,
          transaction.expirationDate != nil else {
      Self.logger.notice("StoreKit current entitlement did not verify")
      return false
    }
    Self.logger.notice("StoreKit returned verified current membership")
    return true
  }

  @MainActor
  private static func purchaseProduct(_ product: Product) async throws -> String {
    Self.logger.notice("Calling Product.purchase on main actor")
    let result = try await product.purchase()
    Self.logger.notice("Apple purchase call returned")
    switch result {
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
