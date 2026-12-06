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
import com.follnexa.app.data.model.ContentItem
import com.follnexa.app.data.model.ContentRequest
import com.follnexa.app.ui.common.FollnexaLoading
import kotlinx.coroutines.GlobalScope
import kotlinx.coroutines.launch
import kotlinx.coroutines.MainScope

@Composable
fun StudioScreen(container: AppContainer, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var items by remember { mutableStateOf<List<ContentItem>>(emptyList()) }
    var title by remember { mutableStateOf("") }
    var body by remember { mutableStateOf("") }

    suspend fun load() {
        loading = true; error = null
        container.repository.content().fold(onSuccess = { items = it.items }, onFailure = { error = it.message })
        loading = false
    }
    LaunchedEffect(Unit) { load() }
    if (loading) { FollnexaLoading(); return }
    LazyColumn(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            TextButton(onClick = onBack) { Text("Back") }
            Text("Content Studio", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.ExtraBold)
            if (error != null) Text(error ?: "", color = MaterialTheme.colorScheme.error)
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(value = title, onValueChange = { title = it }, label = { Text("Title") }, modifier = Modifier.fillMaxWidth())
            Spacer(Modifier.height(8.dp))
            OutlinedTextField(value = body, onValueChange = { body = it }, label = { Text("Caption / draft") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
            Spacer(Modifier.height(8.dp))
            Button(onClick = {
                if (title.isBlank()) return@Button
                GlobalScope.launch {
                    container.repository.createContent(ContentRequest(title = title, body = body, hashtags = "", status = "draft"))
                    title = ""; body = ""; load()
                }
            }) { Text("Save draft") }
        }
        item { Text("Your content", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold) }
        items(items, key = { it.id }) { c ->
            Card(Modifier.fillMaxWidth()) { Column(Modifier.padding(14.dp)) {
                Text(c.title, fontWeight = FontWeight.SemiBold)
                Text(c.status, color = MaterialTheme.colorScheme.primary, style = MaterialTheme.typography.bodySmall)
                if (c.body.isNotBlank()) Text(c.body, maxLines = 2, color = MaterialTheme.colorScheme.onSurfaceVariant)
            } }
        }
    }
}
