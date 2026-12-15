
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

  Scenario: Update a booking with a non-existent ID
    When I authenticate with Restful Booker
    And I select and verify a non-existent booking ID
    And I update that booking with new details
    Then the API response status should be 405

  Scenario: Delete a booking with a non-existent ID
    When I authenticate with Restful Booker
    And I select and verify a non-existent booking ID
    And I delete that booking
    Then the API response status should be 405

  Scenario: Authenticate with invalid credentials
    When I authenticate with invalid Restful Booker credentials
    Then the API response status should be 200
    And the authentication response should report bad credentials

  Scenario: Reject a booking with invalid data
    When I create a booking with invalid details
    Then the API response status should be 500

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
    And the booking response should contain booking details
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

  Scenario: Reject a PUT request without an authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to update that booking without an authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: Reject a PUT request with an invalid authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to update that booking with an invalid authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: Reject a DELETE request without an authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to delete that booking without an authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: Reject a DELETE request with an invalid authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to delete that booking with an invalid authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: Partially update only the firstname of a booking
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I patch only the firstname of that booking
    Then the API response status should be 200
    And the booking response should contain booking details
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should reflect the partial update

  Scenario: Reject a PATCH request without an authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to patch that booking without an authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: Reject a PATCH request with an invalid authentication token
    Given I create a booking with valid details
    And I authenticate with Restful Booker
    When I attempt to patch that booking with an invalid authentication token
    Then the API response status should be 403
    And the unauthorized response should report forbidden
    When I send a GET request to retrieve that booking
    Then the API response status should be 200
    And the retrieved booking should match its original details

  Scenario: PATCH a booking with a non-existent ID
    When I authenticate with Restful Booker
    And I select and verify a non-existent booking ID
    When I patch a non-existent booking with a new firstname
    Then the API response status should be 405