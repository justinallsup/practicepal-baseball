import ExpoModulesCore
import Foundation
import StoreKit

public class PracticePalStoreKitModule: Module {
  private static let productId = "com.practicepal.baseball.monthly"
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
            await transaction.finish()
            self?.sendEvent("onEntitlementsChanged", [:])
          }
        }
      }
    }
    OnDestroy {
      self.updates?.cancel()
      self.updates = nil
    }

    AsyncFunction("getEntitlement") { () async -> Bool in
      await Self.hasEntitlement()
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
      let product = try await Self.loadProduct()
      // Apple's confirmation UI must run on the main actor.
      return try await Self.purchaseProduct(product)
    }
    AsyncFunction("restore") { () async throws -> Bool in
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
    // Only Apple's cryptographically verified, currently entitled subscription
    // grants access. No locally persisted trial date or client override.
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
      await transaction.finish()
      return await hasEntitlement() ? "active" : "pending"
    case .pending: return "pending"
    case .userCancelled: return "cancelled"
    @unknown default: throw BillingError.unavailable
    }
  }

  private enum BillingError: Error {
    case unavailable, unverified
  }
}
