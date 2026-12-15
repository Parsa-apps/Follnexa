package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.LedgerEntry
import com.follnexa.app.ui.common.FollnexaErrorState
import com.follnexa.app.ui.common.FollnexaLoading

@Composable
fun PointsScreen(container: AppContainer, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var balance by remember { mutableIntStateOf(0) }
    var items by remember { mutableStateOf<List<LedgerEntry>>(emptyList()) }

    suspend fun load() {
        loading = true; error = null
        container.repository.points().fold(
            onSuccess = { balance = it.balance; items = it.items },
            onFailure = { error = it.message }
        )
        loading = false
    }
    LaunchedEffect(Unit) { load() }
    if (loading) { FollnexaLoading(); return }

    LazyColumn(
        modifier = Modifier.fillMaxSize().padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Column(horizontalAlignment = Alignment.Start) {
                TextButton(onClick = onBack) { Text("Back") }
                Text("Points", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
                Spacer(Modifier.height(8.dp))
                Card(Modifier.fillMaxWidth()) {
                    Column(Modifier.padding(16.dp)) {
                        Text("Current balance", color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text("$balance", style = MaterialTheme.typography.headlineMedium, color = MaterialTheme.colorScheme.primary)
                    }
                }
                if (error != null) {
                    Spacer(Modifier.height(8.dp))
                    Text(error ?: "", color = MaterialTheme.colorScheme.error)
                }
                Text("Ledger", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            }
        }
        items(items, key = { entry -> entry.id }) { entry ->
            Card(Modifier.fillMaxWidth()) {
                Column(Modifier.padding(14.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(entry.type, fontWeight = FontWeight.SemiBold)
                        Text(
                            (if (entry.amount > 0) "+" else "") + entry.amount.toString(),
                            color = if (entry.amount >= 0) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.error
                        )
                    }
                    Text(entry.description, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text("Balance after: ${entry.balanceAfter}", style = MaterialTheme.typography.bodySmall)
                }
            }
        }
    }
}