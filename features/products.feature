Feature: Product Sorting

  Background:
    Given the user is on the login page
    When the user logs in with username "standard_user" and password "secret_sauce"

  @regression
  Scenario: Sort products by price from low to high
    When the user sorts products by price from low to high
    Then the products should be sorted by price from low to high

  @regression
  Scenario: Sort products by price from high to low
    When the user sorts products by price from high to low
    Then the products should be sorted by price from high to low

  @regression
  Scenario: Sort products by name from A to Z
    When the user sorts products by name from A to Z
    Then the products should be sorted by name from A to Z

  @regression
  Scenario: Sort products by name from Z to A
    When the user sorts products by name from Z to A
    Then the products should be sorted by name from Z to A

  @regression
  Scenario: Add a product to the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    Then the shopping cart should contain 1 items

  @regression
  Scenario: Remove a product from the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    Then the shopping cart should contain 1 items
    When the user removes "Sauce Labs Backpack" from the cart
    Then the shopping cart should contain 0 items

  @regression
  Scenario: Add multiple products to the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    Then the shopping cart should contain 2 items

  @regression
  Scenario: Verify multiple products in the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    Then the shopping cart should contain the following products
      | Sauce Labs Backpack   |
      | Sauce Labs Bike Light |

  @regression
  Scenario: Remove a product from the shopping cart page
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    And the user removes "Sauce Labs Backpack" from the shopping cart
    Then the shopping cart should contain 1 items
    And the shopping cart should contain the following products
      | Sauce Labs Bike Light |

  @regression
  Scenario: Remove all products from the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    And the user removes "Sauce Labs Backpack" from the shopping cart
    And the user removes "Sauce Labs Bike Light" from the shopping cart
    Then the shopping cart should be empty

  @regression
  Scenario: Complete checkout with two products
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters valid customer information
    And the user continues to the order overview
    Then the checkout overview should be displayed
    And the checkout overview should contain the following items
      | Product              | Quantity | Unit price |
      | Sauce Labs Backpack  | 1        | 29.99      |
      | Sauce Labs Bike Light | 1        | 9.99       |
    And the payment information should be "SauceCard #31337"
    And the shipping information should be "Free Pony Express Delivery!"
    And the order subtotal should be 39.98
    And the order tax should be 3.20
    And the order total should be 43.18
    And the order total should equal the subtotal plus tax

  @regression
  Scenario: Complete a purchase successfully
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters valid customer information
    And the user continues to the order overview
    And the user finishes the checkout
    Then the order confirmation message should be displayed
    And the secondary order confirmation message should be "Your order has been dispatched, and will arrive just as fast as the pony can get there!"
    And the order completion illustration should be visible
    And the current page URL pathname should be "/checkout-complete.html"
    When the user clicks Back Home
    Then the products page should be displayed

  @regression
  Scenario: Checkout requires first name
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters customer information with first name "", last name "Pil", and postal code "03125"
    And the user continues to the order overview
    Then the checkout error message should be "Error: First Name is required"
    And the user should remain on the checkout information page

  @regression
  Scenario: Checkout requires last name
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters customer information with first name "Paco", last name "", and postal code "03125"
    And the user continues to the order overview
    Then the checkout error message should be "Error: Last Name is required"
    And the user should remain on the checkout information page

  @regression
  Scenario: Checkout requires postal code
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters customer information with first name "Paco", last name "Pil", and postal code ""
    And the user continues to the order overview
    Then the checkout error message should be "Error: Postal Code is required"
    And the user should remain on the checkout information page

  @regression
  Scenario: Checkout requires first name when all information fields are empty
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters customer information with first name "", last name "", and postal code ""
    And the user continues to the order overview
    Then the checkout error message should be "Error: First Name is required"
    And the user should remain on the checkout information page

  @regression
  Scenario: Cancel checkout information and preserve cart contents
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user cancels checkout information
    Then the shopping cart should contain the following products
      | Sauce Labs Backpack   |
      | Sauce Labs Bike Light |
    And the shopping cart should contain 2 items

  @regression
  Scenario: Cancel checkout overview and preserve selected products
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters valid customer information
    And the user continues to the order overview
    And the user cancels checkout overview
    Then the products page should be displayed
    And the shopping cart should contain 2 items
    And the product "Sauce Labs Backpack" should show "Remove" as its cart action
    And the product "Sauce Labs Bike Light" should show "Remove" as its cart action

