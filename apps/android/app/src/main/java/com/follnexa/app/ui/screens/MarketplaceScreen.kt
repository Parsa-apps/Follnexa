package com.follnexa.app.ui.screens

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.ServiceSummary
import com.follnexa.app.ui.common.FollnexaLoading

@Composable
fun MarketplaceScreen(container: AppContainer, onOpenService: (String) -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var q by remember { mutableStateOf("") }
    var items by remember { mutableStateOf<List<ServiceSummary>>(emptyList()) }
    fun load() {
        loading = true; error = null
    }
    LaunchedEffect(q) {
        loading = true; error = null
        container.repository.services(q = q.ifBlank { null }).fold(
            onSuccess = { items = it.items },
            onFailure = { error = it.message }
        )
        loading = false
    }
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Marketplace", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
        Spacer(Modifier.height(8.dp))
        OutlinedTextField(q, { q = it }, modifier = Modifier.fillMaxWidth(), label = { Text("Search services") }, singleLine = true)
        Spacer(Modifier.height(12.dp))
        when {
            loading -> FollnexaLoading()
            error != null -> Text(error!!, color = MaterialTheme.colorScheme.error)
            items.isEmpty() -> Text("No services found.", color = MaterialTheme.colorScheme.onSurfaceVariant)
            else -> LazyColumn(verticalArrangement = Arrangement.spacedBy(10.dp)) {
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
