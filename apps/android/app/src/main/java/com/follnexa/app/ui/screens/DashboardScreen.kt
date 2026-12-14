package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.ServiceSummary
import com.follnexa.app.ui.common.FollnexaEmptyState
import com.follnexa.app.ui.common.FollnexaErrorState
import com.follnexa.app.ui.common.FollnexaLoading
import com.follnexa.app.ui.common.errorRes
import com.follnexa.app.ui.common.toErrorCode
import kotlinx.coroutines.launch

@Composable
fun DashboardScreen(container: AppContainer, onOpenMarketplace: () -> Unit, onOpenOrders: () -> Unit) {
    val scope = rememberCoroutineScope()
    var loading by remember { mutableStateOf(true) }
    var errorCode by remember { mutableStateOf<String?>(null) }
    var services by remember { mutableStateOf<List<ServiceSummary>>(emptyList()) }
    val user by container.sessionManager.user.collectAsState()

    // One load path: LaunchedEffect owns the initial fetch, rememberCoroutineScope owns retries.
    suspend fun load() {
        loading = true
        errorCode = null
        container.repository.services(page = 1).fold(
            onSuccess = { services = it.items.take(5) },
            onFailure = { errorCode = it.toErrorCode() },
        )
        loading = false
    }

    LaunchedEffect(Unit) { load() }

    when {
        loading -> FollnexaLoading(Modifier.fillMaxSize())
        errorCode != null -> FollnexaErrorState(
            message = stringResource(errorRes(errorCode)),
            onRetry = { scope.launch { load() } },
            modifier = Modifier.fillMaxSize(),
        )
        else -> LazyColumn(
            modifier = Modifier.fillMaxSize().padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            item {
                Text("Welcome, ${user?.name ?: ""}", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
                Text("Grow Together. Create More.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                Spacer(Modifier.height(8.dp))
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Points balance", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("${user?.pointsBalance ?: 0}", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
            item {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Button(onClick = onOpenMarketplace, modifier = Modifier.weight(1f)) { Text("Marketplace") }
                    OutlinedButton(onClick = onOpenOrders, modifier = Modifier.weight(1f)) { Text("Orders") }
                }
            }
            item { Text("Recommended services", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
            if (services.isEmpty()) {
                item {
                    FollnexaEmptyState(
                        title = "No recommendations yet.",
                        description = "Browse the marketplace to find a service for your next project.",
                        actionLabel = "Marketplace",
                        onAction = onOpenMarketplace,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }
            }
            items(services, key = { it.id }) { s ->
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text(s.title, fontWeight = FontWeight.SemiBold)
                        Spacer(Modifier.height(4.dp))
                        Text(s.description, maxLines = 2, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(Modifier.height(8.dp))
                        Text("${s.pricePoints} pts · ${s.deliveryDays} days", color = MaterialTheme.colorScheme.primary)
                    }
                }
            }
        }
    }
}
