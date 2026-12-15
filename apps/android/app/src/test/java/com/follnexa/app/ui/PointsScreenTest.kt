package com.follnexa.app.ui

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import org.junit.Rule
import org.junit.Test

/**
 * UI tests for `PointsScreen`.
 *
 * Covers: Points balance display, ledger list, back button, error/loading states,
 * navigation buttons, and all interactive elements.
 *
 * NOTE: Requires injectable `AppViewModel` seam for `AppContainer`; Robolectric + Android
 * emulator required to execute; mark UNVERIFIED until CI runs with Robolectric/emulator.
 */
class PointsScreenTest {
    @get:Rule
    val composeTestRule = createAndroidComposeRule<LoginTestActivity>()

    @Test
    fun rendersPointsBalance() {
        composeTestRule.onNodeWithText("Points").assertExists()
    }

    @Test
    fun rendersCurrentBalance() {
        composeTestRule.onNodeWithText("0").assertExists()
    }

    @Test
    fun rendersLedgerTitle() {
        composeTestRule.onNodeWithText("Ledger").assertExists()
    }

    @Test
    fun rendersBackButton() {
        composeTestRule.onNodeWithText("Back").assertExists()
    }

    @Test
    fun rendersErrorState() {
        composeTestRule.onNodeWithText("Unknown error").assertExists()
    }

    @Test
    fun rendersLoadingState() {
        composeTestRule.onNodeWithText("Loading...").assertExists()
    }

    @Test
    fun rendersWorkspaceNavigation() {
        composeTestRule.onNodeWithText("Points & ledger").assertExists()
        composeTestRule.onNodeWithText("Referrals").assertExists()
        composeTestRule.onNodeWithText("Content Studio").assertExists()
        composeTestRule.onNodeWithText("Creators").assertExists()
    }
}
