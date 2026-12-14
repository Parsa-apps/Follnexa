package com.follnexa.app.ui.common

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.follnexa.app.R

/**
 * Shared loading / empty / error states.
 *
 * Sizing contract: these composables never size themselves with `fillMaxSize()`.
 * - A screen whose root *is* the state passes `Modifier.fillMaxSize()`.
 * - A state rendered inside a `Column`, a `LazyColumn` item or a `verticalScroll` container
 *   passes a wrap-content modifier (or none).
 *
 * Forcing `fillMaxSize()` from inside a scrollable parent hands the child an infinite
 * height constraint and crashes with `IllegalStateException` at runtime.
 *
 * Text is passed as an already-resolved [String] so the component stays presentational;
 * callers localize with `stringResource(...)` when they have a resource.
 */

@Composable
fun FollnexaLoading(modifier: Modifier = Modifier) {
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        CircularProgressIndicator(modifier = Modifier.padding(24.dp))
    }
}

@Composable
fun FollnexaEmptyState(
    title: String,
    modifier: Modifier = Modifier,
    description: String? = null,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    Column(
        modifier = modifier.padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
        )
        if (description != null) {
            Spacer(Modifier.heightIn(min = 8.dp))
            Text(
                text = description,
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
        if (onAction != null && actionLabel != null) {
            Spacer(Modifier.heightIn(min = 16.dp))
            Button(onClick = onAction) {
                Text(text = actionLabel)
            }
        }
    }
}

@Composable
fun FollnexaErrorState(
    message: String,
    modifier: Modifier = Modifier,
    onRetry: (() -> Unit)? = null,
) {
    Column(
        modifier = modifier.padding(32.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            text = message,
            style = MaterialTheme.typography.bodyLarge,
            color = MaterialTheme.colorScheme.error,
            textAlign = TextAlign.Center,
        )
        if (onRetry != null) {
            Spacer(Modifier.heightIn(min = 16.dp))
            Button(onClick = onRetry) {
                Text(text = stringResource(R.string.common_retry))
            }
        }
    }
}
