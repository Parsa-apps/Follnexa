package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.OrderSummary
import com.follnexa.app.ui.common.FollnexaLoading

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OrdersScreen(container: AppContainer, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<OrderSummary>>(emptyList()) }
    LaunchedEffect(Unit) {
        container.repository.orders().fold(onSuccess = { items = it.orders }, onFailure = { error = it.message })
        loading = false
    }
    Scaffold(topBar = { TopAppBar(title = { Text("Orders") }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null) } }) }) { pad ->
        when {
            loading -> Box(Modifier.padding(pad)) { FollnexaLoading() }
            error != null -> Text(error ?: "Unknown error", Modifier.padding(pad).padding(16.dp), color = MaterialTheme.colorScheme.error)
            items.isEmpty() -> Text("No orders yet.", Modifier.padding(pad).padding(16.dp))
            else -> LazyColumn(Modifier.padding(pad).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                items(items, key = { it.id }) { o ->
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp)) {
                            Text(o.serviceTitle, fontWeight = FontWeight.SemiBold)
                            Text("Status: ${o.status} · ${o.pricePoints} pts", color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("Buyer: ${o.buyerName} / Seller: ${o.sellerName}", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
    }
}
