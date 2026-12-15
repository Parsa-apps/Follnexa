package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.follnexa.app.R
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.OrderSummary
import com.follnexa.app.data.model.ServiceSummary
import com.follnexa.app.ui.common.errorRes
import com.follnexa.app.ui.common.toErrorCode
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch

@Composable
fun DashboardScreen(
    container: AppContainer,
    onOpenMarketplace: () -> Unit,
    onOpenOrders: () -> Unit,
    onOpenPoints: () -> Unit,
    onOpenStudio: () -> Unit,
    onOpenReferrals: () -> Unit,
    onOpenCreators: () -> Unit,
    onOpenService: (String) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val user by container.sessionManager.user.collectAsState()
    var loading by remember { mutableStateOf(true) }
    var services by remember { mutableStateOf<List<ServiceSummary>>(emptyList()) }
    var orders by remember { mutableStateOf<List<OrderSummary>?>(null) }
    var servicesError by remember { mutableStateOf<Int?>(null) }
    var ordersError by remember { mutableStateOf<Int?>(null) }
    var profileError by remember { mutableStateOf<Int?>(null) }

    suspend fun load() = coroutineScope {
        loading = true
        servicesError = null
        ordersError = null
        profileError = null
        val serviceRequest = async { container.repository.services(page = 1) }
        val orderRequest = async { container.repository.orders() }
        val profileRequest = async { container.sessionManager.refreshUser() }
        try {
            serviceRequest.await().fold(
                onSuccess = { services = it.items.take(4) },
                onFailure = { servicesError = errorRes(it.toErrorCode()) },
            )
            orderRequest.await().fold(
                onSuccess = { orders = it.orders },
                onFailure = { ordersError = errorRes(it.toErrorCode()) },
            )
            profileRequest.await().onFailure { profileError = errorRes(it.toErrorCode()) }
        } finally {
            loading = false
        }
    }
    LaunchedEffect(Unit) { load() }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(20.dp),
        verticalArrangement = Arrangement.spacedBy(18.dp),
    ) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("FOLLNEXA", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.primary)
                    Text(stringResource(R.string.dashboard_greeting, user?.name.orEmpty()), style = MaterialTheme.typography.headlineMedium)
                }
                IconButton(onClick = { scope.launch { load() } }, enabled = !loading) {
                    Icon(Icons.Default.Refresh, contentDescription = stringResource(R.string.cd_refresh))
                }
            }
            Text(stringResource(R.string.dashboard_subtitle), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            if (loading) LinearProgressIndicator(Modifier.fillMaxWidth().padding(top = 12.dp))
        }
        item {
            Card(
                onClick = onOpenPoints,
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary, contentColor = MaterialTheme.colorScheme.onPrimary),
            ) {
                Column(Modifier.padding(24.dp)) {
                    Text(stringResource(R.string.dashboard_points_balance), style = MaterialTheme.typography.labelLarge)
                    Text(user?.pointsBalance?.toString() ?: stringResource(R.string.common_not_available), style = MaterialTheme.typography.displayLarge)
                    Text(stringResource(R.string.profile_points_history), style = MaterialTheme.typography.bodyMedium)
                }
            }
            profileError?.let { Text(stringResource(it), color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                DashboardStat(stringResource(R.string.dashboard_active_orders), orders?.count { it.status !in setOf("completed", "cancelled", "refunded") }?.toString(), Modifier.weight(1f), onOpenOrders)
                DashboardStat(stringResource(R.string.dashboard_completed_orders), orders?.count { it.status == "completed" }?.toString(), Modifier.weight(1f), onOpenOrders)
            }
            ordersError?.let { Text(stringResource(it), color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
        }
        item {
            Text(stringResource(R.string.dashboard_quick_actions), style = MaterialTheme.typography.titleMedium)
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilledTonalButton(onClick = onOpenMarketplace, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.nav_marketplace)) }
                FilledTonalButton(onClick = onOpenOrders, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.nav_orders)) }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onOpenStudio, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.upgrade_studio)) }
                OutlinedButton(onClick = onOpenCreators, modifier = Modifier.weight(1f)) { Text(stringResource(R.string.marketplace_browse_creators)) }
            }
        }
        item {
            DashboardSection(stringResource(R.string.dashboard_recent_orders), onOpenOrders)
            if (orders.isNullOrEmpty() && ordersError == null && !loading) {
                Text(stringResource(R.string.dashboard_no_orders_hint), color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
        items(orders.orEmpty().take(3), key = { "order-${it.id}" }) { order ->
            OutlinedCard(onClick = onOpenOrders, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(order.serviceTitle, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text("${order.status.replace('_', ' ')} · ${order.pricePoints} ${stringResource(R.string.common_points)}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
        item {
            Card(onClick = onOpenReferrals, modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)) {
                Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(stringResource(R.string.dashboard_invite_title), style = MaterialTheme.typography.titleMedium)
                    Text(stringResource(R.string.dashboard_invite_body), style = MaterialTheme.typography.bodyMedium)
                }
            }
        }
        item {
            DashboardSection(stringResource(R.string.dashboard_recommended), onOpenMarketplace)
            servicesError?.let { Text(stringResource(it), color = MaterialTheme.colorScheme.error) }
            if (services.isEmpty() && servicesError == null && !loading) {
                OutlinedCard(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(stringResource(R.string.upgrade_services_empty), style = MaterialTheme.typography.titleMedium)
                        Text(stringResource(R.string.upgrade_services_empty_hint), color = MaterialTheme.colorScheme.onSurfaceVariant)
                        TextButton(onClick = onOpenCreators) { Text(stringResource(R.string.marketplace_browse_creators)) }
                    }
                }
            }
        }
        items(services, key = { "service-${it.id}" }) { service ->
            OutlinedCard(onClick = { onOpenService(service.id) }, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(service.title, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Text(service.sellerName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("${service.pricePoints} ${stringResource(R.string.common_points)} · ${stringResource(R.string.common_days, service.deliveryDays)}", color = MaterialTheme.colorScheme.primary)
                }
            }
        }
    }
}

@Composable
private fun DashboardStat(title: String, value: String?, modifier: Modifier, onClick: () -> Unit) {
    OutlinedCard(onClick = onClick, modifier = modifier) {
        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(value ?: stringResource(R.string.common_not_available), style = MaterialTheme.typography.headlineMedium)
            Text(title, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        }
    }
}

@Composable
private fun DashboardSection(title: String, onViewAll: () -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
        TextButton(onClick = onViewAll) { Text(stringResource(R.string.common_view_all)) }
    }
}
