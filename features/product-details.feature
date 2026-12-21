Feature: Product details

  Background:
    Given the user is on the login page
    When the user logs in with username "standard_user" and password "secret_sauce"

  @product-details @regression
  Scenario: View product details and return to the products listing
    When the user opens the product details for "Sauce Labs Onesie"
    Then the product details should show name "Sauce Labs Onesie", description "Rib snap infant onesie for the junior automation engineer in development. Reinforced 3-snap bottom closure, two-needle hemmed sleeved and bottom won't unravel.", and price "$7.99"
    And the product image for "Sauce Labs Onesie" should be visible with matching alt text
    When the user returns to the products listing from product details
    Then the products page should be displayed

  @product-details @regression
  Scenario: Add a product to the cart from its details page
    When the user opens the product details for "Sauce Labs Onesie"
    Then the shopping cart should contain 0 items
    When the user adds the product to the cart from its details page
    Then the shopping cart should contain 1 items
    When the user returns to the products listing from product details
    Then the products page should be displayed
    And the product "Sauce Labs Onesie" should show "Remove" as its cart action
    When the user opens the shopping cart
    Then the shopping cart should contain 1 items
    And the shopping cart should contain the following products
      | Sauce Labs Onesie |
