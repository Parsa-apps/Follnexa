package com.follnexa.app.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.ServiceDetailData
import com.follnexa.app.ui.common.FollnexaLoading
import kotlinx.coroutines.launch

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ServiceDetailScreen(container: AppContainer, serviceId: String, onBack: () -> Unit) {
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var data by remember { mutableStateOf<ServiceDetailData?>(null) }
    var brief by remember { mutableStateOf("") }
    var ordering by remember { mutableStateOf(false) }
    var msg by remember { mutableStateOf<String?>(null) }
    var msgIsError by remember { mutableStateOf(false) }
    val scope = rememberCoroutineScope()

    LaunchedEffect(serviceId) {
        loading = true
        container.repository.service(serviceId).fold(onSuccess = { data = it }, onFailure = { error = it.message })
        loading = false
    }
    Scaffold(topBar = { TopAppBar(title = { Text("Service") }, navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, null) } }) }) { pad ->
        when {
            loading -> Box(Modifier.padding(pad)) { FollnexaLoading() }
            error != null -> Text(text = error ?: "", modifier = Modifier.padding(pad).padding(16.dp), color = MaterialTheme.colorScheme.error)
            data != null -> {
                data?.let { d ->
                    val s = d.service
                Column(Modifier.padding(pad).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(s.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text("by ${s.sellerName}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(s.description)
                    Text("${s.pricePoints} points · ${s.deliveryDays} days delivery", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold)
                    OutlinedTextField(brief, { brief = it }, label = { Text("Project brief") }, modifier = Modifier.fillMaxWidth(), minLines = 3)
                    // Success and failure must not share the same colour role.
                    if (msg != null) {
                        Text(
                            text = msg ?: "",
                            color = if (msgIsError) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.primary,
                        )
                    }
                    Button(onClick = {
                        ordering = true; msg = null
                        scope.launch {
                            container.repository.createOrder(serviceId, brief).fold(
                                onSuccess = { msg = "Order created successfully."; msgIsError = false },
                                onFailure = { msg = it.message ?: "Order failed"; msgIsError = true }
                            )
                            ordering = false
                        }
                    }, enabled = !ordering && brief.isNotBlank(), modifier = Modifier.fillMaxWidth()) { Text(if (ordering) "Processing..." else "Pay with points") }
                }
                }
            }
        }
    }
}
