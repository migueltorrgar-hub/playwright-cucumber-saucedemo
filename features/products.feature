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
    And the user enters customer information with first name "Paco", last name "Pil", and postal code "03125"
    And the user continues to the order overview
    Then the checkout overview should be displayed
    And the checkout should contain the following products
      | Sauce Labs Backpack   |
      | Sauce Labs Bike Light |
    And the order subtotal should be 39.98
    And the order tax should be 3.20
    And the order total should be 43.18


    @regression
  Scenario: Complete a purchase successfully
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user proceeds to checkout
    And the user enters customer information with first name "Paco", last name "Pil", and postal code "03125"
    And the user continues to the order overview
    And the user finishes the checkout
    Then the order confirmation message should be displayed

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

