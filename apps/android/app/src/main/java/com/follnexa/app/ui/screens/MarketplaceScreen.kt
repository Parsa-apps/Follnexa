package com.follnexa.app.ui.screens

import androidx.compose.foundation.clickable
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
fun MarketplaceScreen(container: AppContainer, onOpenService: (String) -> Unit) {
    val scope = rememberCoroutineScope()
    var loading by remember { mutableStateOf(true) }
    var errorCode by remember { mutableStateOf<String?>(null) }
    var q by remember { mutableStateOf("") }
    var items by remember { mutableStateOf<List<ServiceSummary>>(emptyList()) }

    // One load path: LaunchedEffect(q) owns search-driven fetches, scope owns retries.
    suspend fun load() {
        loading = true
        errorCode = null
        container.repository.services(q = q.ifBlank { null }).fold(
            onSuccess = { items = it.items },
            onFailure = { errorCode = it.toErrorCode() },
        )
        loading = false
    }

    LaunchedEffect(q) { load() }

    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Marketplace", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(q, { q = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Search services") }, singleLine = true)
        Spacer(Modifier.height(12.dp))
        when {
            loading -> FollnexaLoading(Modifier.fillMaxWidth().padding(vertical = 48.dp))
            errorCode != null -> FollnexaErrorState(
                message = stringResource(errorRes(errorCode)),
                onRetry = { scope.launch { load() } },
            )
            items.isEmpty() -> FollnexaEmptyState(
                title = "No services found.",
                description = "Try a different keyword or clear the search field.",
                modifier = Modifier.fillMaxWidth(),
            )
            else -> LazyColumn(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(items, key = { it.id }) { s ->
                    Card(Modifier.fillMaxWidth().clickable { onOpenService(s.id) }) {
                        Column(Modifier.padding(16.dp)) {
                            Text(s.title, fontWeight = FontWeight.SemiBold)
                            Text(s.sellerName, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(s.description, maxLines = 2, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(8.dp))
                            Text("${s.pricePoints} pts · ${s.deliveryDays} days · ★ ${s.rating}", color = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
        }
    }
}
