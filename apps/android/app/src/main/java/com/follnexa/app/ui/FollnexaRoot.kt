package com.follnexa.app.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountCircle
import androidx.compose.material.icons.filled.Campaign
import androidx.compose.material.icons.filled.Dashboard
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.Storefront
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import com.follnexa.app.R
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.follnexa.app.data.AppContainer
import com.follnexa.app.ui.screens.*
import com.follnexa.app.ui.viewmodel.AppViewModel

sealed class Dest(val route: String, val label: String, val icon: ImageVector) {
    data object Dashboard : Dest("dashboard", "Dashboard", Icons.Filled.Dashboard)
    data object Marketplace : Dest("marketplace", "Marketplace", Icons.Filled.Storefront)
    data object Campaigns : Dest("campaigns", "Campaigns", Icons.Filled.Campaign)
    data object Notifications : Dest("notifications", "Notifications", Icons.Filled.Notifications)
    data object Profile : Dest("profile", "Profile", Icons.Filled.AccountCircle)
}

private val bottomDests = listOf(Dest.Dashboard, Dest.Marketplace, Dest.Campaigns, Dest.Notifications, Dest.Profile)

@Composable
fun FollnexaRoot(
    container: AppContainer,
    initialResetToken: String? = null,
    onResetHandled: () -> Unit = {},
) {
    val vm: AppViewModel = viewModel(factory = AppViewModel.factory(container))
    val boot by vm.bootstrapping.collectAsState()
    val user by vm.user.collectAsState()
    val onboardingDone by vm.onboardingDone.collectAsState()
    val unread by vm.unread.collectAsState()

    if (boot) {
        SplashScreen()
        return
    }

    val nav = rememberNavController()
    if (user == null) {
        LaunchedEffect(initialResetToken) {
            if (!initialResetToken.isNullOrBlank()) {
                nav.navigate("reset-password/$initialResetToken") { launchSingleTop = true }
                onResetHandled()
            }
        }
        NavHost(navController = nav, startDestination = if (onboardingDone) "login" else "onboarding") {
            composable("onboarding") { OnboardingScreen(onDone = { vm.completeOnboarding(); nav.navigate("login") { popUpTo("onboarding") { inclusive = true } } }) }
            composable("login") {
                LoginScreen(
                    vm = vm,
                    onRegister = { nav.navigate("register") },
                    onForgotPassword = { nav.navigate("forgot-password") },
                )
            }
            composable("register") { RegisterScreen(vm = vm, onLogin = { nav.popBackStack() }) }
            composable("forgot-password") {
                ForgotPasswordScreen(vm = vm, onBack = { nav.popBackStack() })
            }
            composable("reset-password/{token}") { back ->
                ResetPasswordScreen(
                    vm = vm,
                    token = back.arguments?.getString("token") ?: "",
                    onBack = { nav.popBackStack() },
                )
            }
        }
        return
    }

    Scaffold(
        bottomBar = {
            NavigationBar {
                val entry by nav.currentBackStackEntryAsState()
                val current = entry?.destination?.route
                val selectedRoute = when {
                    current?.startsWith("service/") == true -> Dest.Marketplace.route
                    current in listOf("points", "referrals", "studio", "creators", "settings") -> Dest.Profile.route
                    current == "orders" -> Dest.Dashboard.route
                    else -> current
                }
                bottomDests.forEach { d ->
                    val label = stringResource(when (d) {
                        Dest.Dashboard -> R.string.nav_dashboard
                        Dest.Marketplace -> R.string.nav_marketplace
                        Dest.Campaigns -> R.string.nav_campaigns
                        Dest.Notifications -> R.string.nav_notifications
                        Dest.Profile -> R.string.nav_profile
                    })
                    NavigationBarItem(
                        selected = selectedRoute == d.route,
                        onClick = {
                            nav.navigate(d.route) {
                                popUpTo(nav.graph.findStartDestination().id) { saveState = true }
                                launchSingleTop = true
                                restoreState = true
                            }
                        },
                        icon = {
                            if (d == Dest.Notifications && unread > 0) {
                                BadgedBox(badge = { Badge { Text(unread.coerceAtMost(99).toString()) } }) {
                                    Icon(d.icon, contentDescription = label)
                                }
                            } else Icon(d.icon, contentDescription = label)
                        },
                        label = { Text(label, maxLines = 1) },
                        alwaysShowLabel = selectedRoute == d.route
                    )
                }
            }
        }
    ) { padding ->
        NavHost(navController = nav, startDestination = Dest.Dashboard.route, modifier = Modifier.padding(padding)) {
            composable(Dest.Dashboard.route) {
                DashboardScreen(
                    container = container,
                    onOpenMarketplace = { nav.navigate(Dest.Marketplace.route) },
                    onOpenOrders = { nav.navigate("orders") },
                    onOpenPoints = { nav.navigate("points") },
                    onOpenStudio = { nav.navigate("studio") },
                    onOpenReferrals = { nav.navigate("referrals") },
                    onOpenCreators = { nav.navigate("creators") },
                    onOpenService = { nav.navigate("service/$it") },
                )
            }
            composable(Dest.Marketplace.route) { MarketplaceScreen(container = container, onOpenService = { nav.navigate("service/$it") }) }
            composable(Dest.Campaigns.route) { CampaignsScreen(container = container) }
            composable(Dest.Notifications.route) { NotificationsScreen(container = container) }
            composable(Dest.Profile.route) {
                ProfileScreen(
                    container = container,
                    vm = vm,
                    onOpenPoints = { nav.navigate("points") },
                    onOpenReferrals = { nav.navigate("referrals") },
                    onOpenStudio = { nav.navigate("studio") },
                    onOpenCreators = { nav.navigate("creators") },
                    onOpenSettings = { nav.navigate("settings") },
                )
            }
            composable("service/{id}") { back -> ServiceDetailScreen(container = container, serviceId = back.arguments?.getString("id") ?: "", onBack = { nav.popBackStack() }) }
            composable("orders") { OrdersScreen(container = container, onBack = { nav.popBackStack() }) }
            composable("points") { PointsScreen(container = container, onBack = { nav.popBackStack() }) }
            composable("referrals") { ReferralsScreen(container = container, onBack = { nav.popBackStack() }) }
            composable("studio") { StudioScreen(container = container, onBack = { nav.popBackStack() }) }
            composable("creators") { CreatorsScreen(container = container, onBack = { nav.popBackStack() }) }
            composable("settings") { SettingsScreen(container = container, vm = vm, onBack = { nav.popBackStack() }) }
        }
    }
}
