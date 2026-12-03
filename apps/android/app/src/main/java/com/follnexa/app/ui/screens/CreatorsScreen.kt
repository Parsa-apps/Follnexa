package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.CreatorProfile
import com.follnexa.app.ui.common.FollnexaLoading

@Composable
fun CreatorsScreen(container: AppContainer, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<CreatorProfile>>(emptyList()) }

    LaunchedEffect(Unit) {
        loading = true
        container.repository.creators().fold(
            onSuccess = { items = it.items },
            onFailure = { error = it.message }
        )
        loading = false
    }
    if (loading) { FollnexaLoading(); return }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            TextButton(onClick = onBack) { Text("Back") }
            Text("Creators", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            if (error != null) Text(error ?: "", color = MaterialTheme.colorScheme.error)
        }
        items(items, key = { it.userId }) { c ->
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp)) {
                Text(c.name, fontWeight = FontWeight.SemiBold)
                if (c.headline.isNotBlank()) Text(c.headline, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text(c.categories.joinToString(" · "), style = MaterialTheme.typography.bodySmall)
            } }
        }
    }
}
