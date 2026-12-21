Feature: Shopping cart management

  Background:
    Given the user is on the login page
    When the user logs in with username "standard_user" and password "secret_sauce"

  @regression
  Scenario: Add all available products to the shopping cart
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user adds "Sauce Labs Bolt T-Shirt" to the cart
    And the user adds "Sauce Labs Fleece Jacket" to the cart
    And the user adds "Sauce Labs Onesie" to the cart
    And the user adds "Test.allTheThings() T-Shirt (Red)" to the cart
    Then the shopping cart should contain 6 items

  @regression
  Scenario: An unadded product has no remove action
    Then the shopping cart should contain 0 items
    And the product "Sauce Labs Backpack" should show "Add to cart" as its cart action

  @regression
  Scenario: An added product cannot be added a second time
    When the user adds "Sauce Labs Backpack" to the cart
    Then the shopping cart should contain 1 items
    And the product "Sauce Labs Backpack" should show "Remove" as its cart action

  @regression
  Scenario: Cart contents remain consistent after sorting products
    When the user adds "Sauce Labs Backpack" to the cart
    And the user adds "Sauce Labs Bike Light" to the cart
    And the user sorts products by price from low to high
    Then the product "Sauce Labs Backpack" should show "Remove" as its cart action
    And the product "Sauce Labs Bike Light" should show "Remove" as its cart action
    And the shopping cart should contain 2 items
    When the user opens the shopping cart
    Then the shopping cart should contain the following products in any order
      | Sauce Labs Backpack   |
      | Sauce Labs Bike Light |

  @regression
  Scenario: Removing the last product from the cart clears the counter
    When the user adds "Sauce Labs Backpack" to the cart
    And the user opens the shopping cart
    And the user removes "Sauce Labs Backpack" from the shopping cart
    Then the shopping cart should contain 0 items
    And the shopping cart counter should be hidden
    And the shopping cart should be empty
