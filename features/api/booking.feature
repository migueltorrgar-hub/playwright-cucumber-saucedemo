
@api

Feature: Booking API

  As an API tester
  I want to retrieve booking information
  So that I can verify the booking API works correctly

  Scenario: Retrieve all booking IDs successfully
    When I send a GET request to retrieve all booking IDs
    Then the API response status should be 200
    And the API response should contain booking IDs
    And the API response content type should be JSON


  Scenario: Retrieve a booking by ID successfully
    When I send a GET request to retrieve all booking IDs
    And I select the first booking ID
    And I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the booking response should contain booking details

  Scenario: Retrieve a booking with a non-existent ID
    When I send a GET request using a non-existent booking ID
    Then the API response status should be 404

  Scenario: Create a booking successfully
    When I create a booking with valid details
    Then the API response status should be 200
    And the API response should contain the generated booking ID
    And the created booking should match the submitted details

  Scenario: Update a booking successfully
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I update that booking with new details
    Then the API response status should be 200
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match the updated details

  Scenario: Delete a booking successfully
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I delete that booking
    Then the API response status should be 201
    When I send a GET request to retrieve that booking
    Then the API response status should be 404