package com.follnexa.app.ui.screens

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.follnexa.app.R
import com.follnexa.app.data.AppContainer
import com.follnexa.app.data.model.ServiceListData
import com.follnexa.app.ui.common.FollnexaEmptyState
import com.follnexa.app.ui.common.FollnexaErrorState
import com.follnexa.app.ui.common.errorRes
import com.follnexa.app.ui.common.toErrorCode
import kotlinx.coroutines.delay

@Composable
fun MarketplaceScreen(container: AppContainer, onOpenService: (String) -> Unit) {
    var query by rememberSaveable { mutableStateOf("") }
    var category by rememberSaveable { mutableStateOf<String?>(null) }
    var sort by rememberSaveable { mutableStateOf("newest") }
    var page by rememberSaveable { mutableStateOf(1) }
    var retry by remember { mutableStateOf(0) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<Int?>(null) }
    var result by remember { mutableStateOf(ServiceListData()) }
    var sortMenu by remember { mutableStateOf(false) }
    val sorts = listOf(
        "newest" to R.string.marketplace_sort_newest,
        "rating" to R.string.marketplace_sort_rating,
        "price_asc" to R.string.marketplace_sort_price_asc,
        "price_desc" to R.string.marketplace_sort_price_desc,
    )

    // A single effect owns every request. Changing inputs cancels stale responses;
    // the debounce prevents a request for every keystroke.
    LaunchedEffect(query, category, sort, page, retry) {
        loading = true
        error = null
        delay(350)
        container.repository.services(page = page, q = query.trim().ifBlank { null }, category = category, sort = sort).fold(
            onSuccess = { result = it },
            onFailure = { error = errorRes(it.toErrorCode()) },
        )
        loading = false
    }

    Column(Modifier.fillMaxSize().padding(horizontal = 20.dp)) {
        Spacer(Modifier.height(16.dp))
        Text(stringResource(R.string.marketplace_title), style = MaterialTheme.typography.headlineMedium)
        Text(stringResource(R.string.marketplace_subtitle), style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
        Spacer(Modifier.height(16.dp))
        OutlinedTextField(
            value = query,
            onValueChange = { query = it; page = 1 },
            label = { Text(stringResource(R.string.marketplace_search_hint)) },
            modifier = Modifier.fillMaxWidth(),
            singleLine = true,
        )
        Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(selected = category == null, onClick = { category = null; page = 1 }, label = { Text(stringResource(R.string.marketplace_all_categories)) })
            result.categories.forEach { entry ->
                FilterChip(selected = category == entry.category, onClick = { category = entry.category; page = 1 }, label = { Text(entry.category) })
            }
        }
        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
            Text(stringResource(R.string.marketplace_results, result.total), modifier = Modifier.padding(top = 12.dp), style = MaterialTheme.typography.bodyMedium)
            Box {
                TextButton(onClick = { sortMenu = true }) { Text(stringResource(sorts.first { it.first == sort }.second)) }
                DropdownMenu(expanded = sortMenu, onDismissRequest = { sortMenu = false }) {
                    sorts.forEach { option ->
                        DropdownMenuItem(text = { Text(stringResource(option.second)) }, onClick = { sort = option.first; page = 1; sortMenu = false })
                    }
                }
            }
        }
        if (loading) LinearProgressIndicator(Modifier.fillMaxWidth())
        when {
            error != null -> FollnexaErrorState(message = stringResource(error!!), onRetry = { retry++ })
            !loading && result.items.isEmpty() -> FollnexaEmptyState(
                title = stringResource(R.string.marketplace_empty_title),
                description = stringResource(R.string.marketplace_empty_hint),
                actionLabel = stringResource(R.string.common_clear_filters),
                onAction = { query = ""; category = null; sort = "newest"; page = 1; retry++ },
            )
            else -> LazyColumn(
                modifier = Modifier.weight(1f),
                contentPadding = PaddingValues(vertical = 12.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                // Hide previous results while filters change, avoiding misleading matches.
                if (!loading) items(result.items, key = { it.id }) { service ->
                    OutlinedCard(onClick = { onOpenService(service.id) }, modifier = Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(service.category, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                            Text(service.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, maxLines = 2, overflow = TextOverflow.Ellipsis)
                            Text(service.sellerName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(service.description, maxLines = 2, overflow = TextOverflow.Ellipsis, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            HorizontalDivider()
                            Text("${service.pricePoints} ${stringResource(R.string.common_points)} · ${stringResource(R.string.common_days, service.deliveryDays)}", color = MaterialTheme.colorScheme.primary)
                            if (service.reviewsCount > 0) Text("★ ${service.rating} · ${stringResource(R.string.common_reviews, service.reviewsCount)}", style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
        if (error == null && result.pages > 1) {
            Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
                TextButton(onClick = { page-- }, enabled = !loading && page > 1) { Text(stringResource(R.string.common_previous)) }
                Text(stringResource(R.string.common_page_of, page, result.pages), modifier = Modifier.padding(top = 12.dp))
                TextButton(onClick = { page++ }, enabled = !loading && page < result.pages) { Text(stringResource(R.string.common_next)) }
            }
        }
    }
}
