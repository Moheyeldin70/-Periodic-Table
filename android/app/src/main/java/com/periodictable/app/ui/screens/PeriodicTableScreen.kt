package com.periodictable.app.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.periodictable.app.model.AppTab
import com.periodictable.app.model.ElementData
import com.periodictable.app.model.StateLocale
import com.periodictable.app.model.UiStrings
import com.periodictable.app.ui.theme.CATEGORY_ORDER
import com.periodictable.app.ui.theme.STATE_ORDER
import com.periodictable.app.ui.theme.categoryPalette
import com.periodictable.app.ui.theme.stateAccentColor
import com.periodictable.app.ui.theme.stateIcon
import kotlinx.coroutines.delay

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun PeriodicTableScreen(
    elements: List<ElementData>,
    matchedNumbers: Set<Int>,
    selectedElement: ElementData?,
    lang: String,
    isDark: Boolean,
    ui: UiStrings,
    categories: Map<String, Map<String, String>>,
    states: Map<String, StateLocale>,
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    selectedState: String?,
    onStateChange: (String?) -> Unit,
    selectedCategory: String?,
    onCategoryChange: (String?) -> Unit,
    onClearFilters: () -> Unit,
    viewMode: AppTab,
    animateEntrance: Boolean,
    onSelectElement: (ElementData) -> Unit,
) {
    val hasActiveFilter = searchQuery.isNotBlank() || selectedState != null || selectedCategory != null

    val stateCounts = remember(elements) {
        STATE_ORDER.associateWith { st -> elements.count { it.state == st } }
    }
    val categoryCounts = remember(elements) {
        CATEGORY_ORDER.associateWith { cat -> elements.count { it.category == cat } }
    }

    if (viewMode == AppTab.CARDS) {
        val matchedElements = remember(elements, matchedNumbers) {
            elements.filter { matchedNumbers.contains(it.number) }
        }

        Column(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background)
        ) {
            FilterToolbar(
                elementsCount = elements.size,
                matchedCount = matchedNumbers.size,
                lang = lang,
                isDark = isDark,
                ui = ui,
                categories = categories,
                states = states,
                stateCounts = stateCounts,
                categoryCounts = categoryCounts,
                searchQuery = searchQuery,
                onSearchChange = onSearchChange,
                selectedState = selectedState,
                onStateChange = onStateChange,
                selectedCategory = selectedCategory,
                onCategoryChange = onCategoryChange,
                hasActiveFilter = hasActiveFilter,
                onClearFilters = onClearFilters,
            )

            if (matchedElements.isEmpty()) {
                EmptyFilterState(ui = ui, onClearFilters = onClearFilters)
            } else {
                LazyVerticalGrid(
                    columns = GridCells.Adaptive(minSize = 172.dp),
                    contentPadding = PaddingValues(12.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.fillMaxSize(),
                ) {
                    itemsIndexed(
                        items = matchedElements,
                        key = { _, el -> el.number },
                    ) { index, el ->
                        IndexElementCard(
                            element = el,
                            lang = lang,
                            isDark = isDark,
                            categories = categories,
                            states = states,
                            isSelected = selectedElement?.number == el.number,
                            animateEntrance = animateEntrance,
                            enterDelayMs = (index.coerceAtMost(16)) * 14L,
                            onClick = { onSelectElement(el) },
                        )
                    }
                }
            }
        }
        return
    }

    // Standard Periodic Table View: toolbar scrolls smoothly with the periodic table
    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(MaterialTheme.colorScheme.background)
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding(),
    ) {
        FilterToolbar(
            elementsCount = elements.size,
            matchedCount = matchedNumbers.size,
            lang = lang,
            isDark = isDark,
            ui = ui,
            categories = categories,
            states = states,
            stateCounts = stateCounts,
            categoryCounts = categoryCounts,
            searchQuery = searchQuery,
            onSearchChange = onSearchChange,
            selectedState = selectedState,
            onStateChange = onStateChange,
            selectedCategory = selectedCategory,
            onCategoryChange = onCategoryChange,
            hasActiveFilter = hasActiveFilter,
            onClearFilters = onClearFilters,
        )

        PeriodicTableMatrix(
            elements = elements,
            matchedNumbers = matchedNumbers,
            selectedElement = selectedElement,
            lang = lang,
            isDark = isDark,
            ui = ui,
            states = states,
            animateEntrance = animateEntrance,
            onSelectElement = onSelectElement,
            onSelectCategory = { cat ->
                onCategoryChange(if (selectedCategory == cat) null else cat)
            },
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FilterToolbar(
    elementsCount: Int,
    matchedCount: Int,
    lang: String,
    isDark: Boolean,
    ui: UiStrings,
    categories: Map<String, Map<String, String>>,
    states: Map<String, StateLocale>,
    stateCounts: Map<String, Int>,
    categoryCounts: Map<String, Int>,
    searchQuery: String,
    onSearchChange: (String) -> Unit,
    selectedState: String?,
    onStateChange: (String?) -> Unit,
    selectedCategory: String?,
    onCategoryChange: (String?) -> Unit,
    hasActiveFilter: Boolean,
    onClearFilters: () -> Unit,
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 14.dp, vertical = 10.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        FlowRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            // Slim Search Input matching original UI
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surface,
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                modifier = Modifier
                    .weight(1f, fill = true)
                    .height(40.dp),
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = Icons.Filled.Search,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(16.dp),
                    )
                    Box(modifier = Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                        if (searchQuery.isEmpty()) {
                            Text(
                                text = ui.searchPlaceholder,
                                fontSize = 13.sp,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                        BasicTextField(
                            value = searchQuery,
                            onValueChange = onSearchChange,
                            singleLine = true,
                            textStyle = TextStyle(
                                fontSize = 13.sp,
                                color = MaterialTheme.colorScheme.onSurface,
                            ),
                            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                    if (searchQuery.isNotEmpty()) {
                        Icon(
                            imageVector = Icons.Filled.Close,
                            contentDescription = ui.clearFilters,
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier
                                .size(16.dp)
                                .clickable { onSearchChange("") },
                        )
                    }
                }
            }

            // Segmented State Selector matching original UI
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.7f),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                modifier = Modifier.height(40.dp),
            ) {
                Row(
                    modifier = Modifier
                        .horizontalScroll(rememberScrollState())
                        .padding(4.dp),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    val allSelected = selectedState == null
                    Surface(
                        shape = RoundedCornerShape(8.dp),
                        color = if (allSelected) MaterialTheme.colorScheme.surface else Color.Transparent,
                        modifier = Modifier
                            .clip(RoundedCornerShape(8.dp))
                            .clickable { onStateChange(null) },
                    ) {
                        Text(
                            text = ui.allStates,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (allSelected) {
                                MaterialTheme.colorScheme.onSurface
                            } else {
                                MaterialTheme.colorScheme.onSurfaceVariant
                            },
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        )
                    }

                    STATE_ORDER.forEach { st ->
                        val active = selectedState == st
                        val stateName = states[st]?.names?.get(lang)
                            ?: states[st]?.names?.get("en")
                            ?: st
                        val count = stateCounts[st] ?: 0
                        val icon = stateIcon(st)
                        val iconTint = stateAccentColor(st, isDark)
                        Surface(
                            shape = RoundedCornerShape(8.dp),
                            color = if (active) MaterialTheme.colorScheme.surface else Color.Transparent,
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .clickable { onStateChange(if (active) null else st) },
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = null,
                                    tint = iconTint,
                                    modifier = Modifier.size(13.dp),
                                )
                                Text(
                                    text = "$stateName $count",
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (active) {
                                        MaterialTheme.colorScheme.onSurface
                                    } else {
                                        MaterialTheme.colorScheme.onSurfaceVariant
                                    },
                                )
                            }
                        }
                    }
                }
            }
        }

        // Category Legend Pills
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .horizontalScroll(rememberScrollState()),
            horizontalArrangement = Arrangement.spacedBy(6.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            val allCatsSelected = selectedCategory == null
            Surface(
                shape = RoundedCornerShape(9.dp),
                color = if (allCatsSelected) {
                    MaterialTheme.colorScheme.onBackground
                } else {
                    MaterialTheme.colorScheme.surface
                },
                border = BorderStroke(
                    1.dp,
                    if (allCatsSelected) MaterialTheme.colorScheme.onBackground else MaterialTheme.colorScheme.outline,
                ),
                modifier = Modifier
                    .clip(RoundedCornerShape(9.dp))
                    .clickable { onCategoryChange(null) },
            ) {
                Text(
                    text = ui.allCategories,
                    fontSize = 11.5.sp,
                    fontWeight = FontWeight.Medium,
                    color = if (allCatsSelected) {
                        MaterialTheme.colorScheme.background
                    } else {
                        MaterialTheme.colorScheme.onSurface
                    },
                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                )
            }

            CATEGORY_ORDER.forEach { cat ->
                val active = selectedCategory == cat
                val palette = categoryPalette(cat, isDark)
                val catName = categories[cat]?.get(lang)
                    ?: categories[cat]?.get("en")
                    ?: cat
                val count = categoryCounts[cat] ?: 0
                Surface(
                    shape = RoundedCornerShape(9.dp),
                    color = if (active) palette.container else MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, if (active) palette.border else MaterialTheme.colorScheme.outline),
                    modifier = Modifier
                        .clip(RoundedCornerShape(9.dp))
                        .clickable { onCategoryChange(if (active) null else cat) },
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(9.dp)
                                .clip(RoundedCornerShape(2.dp))
                                .background(palette.swatch)
                        )
                        Text(
                            text = "$catName $count",
                            fontSize = 11.5.sp,
                            fontWeight = FontWeight.Medium,
                            color = if (active) palette.content else MaterialTheme.colorScheme.onSurface,
                        )
                    }
                }
            }
        }

        // Metadata Status & Reset Row matching "Showing 118 of 118 elements · State at 25 °C (298 K)"
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "${ui.showingCount} $matchedCount ${ui.ofElements} $elementsCount · ${ui.roomTempNote}",
                fontSize = 11.5.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.weight(1f),
            )
            if (hasActiveFilter) {
                TextButton(
                    onClick = onClearFilters,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 0.dp),
                    modifier = Modifier.height(26.dp),
                ) {
                    Icon(
                        imageVector = Icons.Filled.Refresh,
                        contentDescription = null,
                        modifier = Modifier.size(13.dp),
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(ui.clearFilters, fontSize = 11.5.sp)
                }
            }
        }
    }
}

@Composable
private fun EmptyFilterState(
    ui: UiStrings,
    onClearFilters: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            color = MaterialTheme.colorScheme.surface,
        ) {
            Column(
                modifier = Modifier.padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text(
                    text = ui.noResults,
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Bold,
                    textAlign = TextAlign.Center,
                )
                Text(
                    text = ui.noResultsHint,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(4.dp))
                TextButton(onClick = onClearFilters) {
                    Text(ui.clearFilters)
                }
            }
        }
    }
}

@Composable
private fun PeriodicTableMatrix(
    elements: List<ElementData>,
    matchedNumbers: Set<Int>,
    selectedElement: ElementData?,
    lang: String,
    isDark: Boolean,
    ui: UiStrings,
    states: Map<String, StateLocale>,
    animateEntrance: Boolean,
    onSelectElement: (ElementData) -> Unit,
    onSelectCategory: (String) -> Unit,
) {
    val outerDir = LocalLayoutDirection.current
    val horizontalScroll = rememberScrollState()

    val elementByPos = remember(elements) {
        elements.associateBy { it.gridRow to it.gridCol }
    }

    BoxWithConstraints(modifier = Modifier.fillMaxWidth()) {
        val periodAxisWidth: Dp = 24.dp
        val gap: Dp = 5.dp
        val horizontalPadding: Dp = 12.dp
        val fitCellWidth = (maxWidth - (horizontalPadding * 2) - periodAxisWidth - (gap * 18)) / 18f
        val cellWidth: Dp = fitCellWidth.coerceAtLeast(62.dp)
        val cellHeight: Dp = (cellWidth * 1.12f).coerceIn(72.dp, 86.dp)

        CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .horizontalScroll(horizontalScroll)
                    .padding(horizontal = horizontalPadding, vertical = 6.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(gap)) {
                    // Group Header Row (1..18)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(gap),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Spacer(modifier = Modifier.width(periodAxisWidth))
                        for (g in 1..18) {
                            Text(
                                text = g.toString(),
                                fontSize = 11.sp,
                                fontFamily = FontFamily.Monospace,
                                fontWeight = FontWeight.Medium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                textAlign = TextAlign.Center,
                                modifier = Modifier.width(cellWidth),
                            )
                        }
                    }

                    // Periods 1..7
                    for (row in 1..7) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(gap),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Box(
                                modifier = Modifier
                                    .width(periodAxisWidth)
                                    .height(cellHeight),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text(
                                    text = row.toString(),
                                    fontSize = 11.sp,
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.Medium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }

                            for (col in 1..18) {
                                val el = elementByPos[row to col]
                                if (el != null) {
                                    CompactPeriodicTile(
                                        element = el,
                                        lang = lang,
                                        isDark = isDark,
                                        states = states,
                                        isMatched = matchedNumbers.contains(el.number),
                                        isSelected = selectedElement?.number == el.number,
                                        animateEntrance = animateEntrance,
                                        enterDelayMs = ((row - 1 + col - 1) * 10L).coerceAtMost(240L),
                                        width = cellWidth,
                                        height = cellHeight,
                                        onClick = { onSelectElement(el) },
                                    )
                                } else if (row == 6 && col == 3) {
                                    SeriesPlaceholderMarker(
                                        rangeLabel = "57–71",
                                        shortLabel = ui.lanthanidesShort,
                                        outerDir = outerDir,
                                        isDark = isDark,
                                        isLanthanide = true,
                                        width = cellWidth,
                                        height = cellHeight,
                                        onClick = { onSelectCategory("lanthanide") },
                                    )
                                } else if (row == 7 && col == 3) {
                                    SeriesPlaceholderMarker(
                                        rangeLabel = "89–103",
                                        shortLabel = ui.actinidesShort,
                                        outerDir = outerDir,
                                        isDark = isDark,
                                        isLanthanide = false,
                                        width = cellWidth,
                                        height = cellHeight,
                                        onClick = { onSelectCategory("actinide") },
                                    )
                                } else {
                                    Spacer(
                                        modifier = Modifier
                                            .width(cellWidth)
                                            .height(cellHeight)
                                    )
                                }
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(6.dp))

                    // Row 9: Lanthanides (57–71)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(gap),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val seriesLabelWidth = periodAxisWidth + gap + (cellWidth * 3) + (gap * 2)
                        CompositionLocalProvider(LocalLayoutDirection provides outerDir) {
                            Box(
                                modifier = Modifier
                                    .width(seriesLabelWidth)
                                    .height(cellHeight)
                                    .padding(horizontal = 8.dp),
                                contentAlignment = Alignment.CenterEnd,
                            ) {
                                Text(
                                    text = ui.lanthanidesSeries,
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (isDark) Color(0xFFFDBA74) else Color(0xFFC2410C),
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        for (col in 4..18) {
                            val el = elementByPos[9 to col]
                            if (el != null) {
                                CompactPeriodicTile(
                                    element = el,
                                    lang = lang,
                                    isDark = isDark,
                                    states = states,
                                    isMatched = matchedNumbers.contains(el.number),
                                    isSelected = selectedElement?.number == el.number,
                                    animateEntrance = animateEntrance,
                                    enterDelayMs = ((8 + col - 1) * 10L).coerceAtMost(240L),
                                    width = cellWidth,
                                    height = cellHeight,
                                    onClick = { onSelectElement(el) },
                                )
                            } else {
                                Spacer(modifier = Modifier.width(cellWidth).height(cellHeight))
                            }
                        }
                    }

                    // Row 10: Actinides (89–103)
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(gap),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        val seriesLabelWidth = periodAxisWidth + gap + (cellWidth * 3) + (gap * 2)
                        CompositionLocalProvider(LocalLayoutDirection provides outerDir) {
                            Box(
                                modifier = Modifier
                                    .width(seriesLabelWidth)
                                    .height(cellHeight)
                                    .padding(horizontal = 8.dp),
                                contentAlignment = Alignment.CenterEnd,
                            ) {
                                Text(
                                    text = ui.actinidesSeries,
                                    fontSize = 11.5.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = if (isDark) Color(0xFFF0ABFC) else Color(0xFFA21CAF),
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                        for (col in 4..18) {
                            val el = elementByPos[10 to col]
                            if (el != null) {
                                CompactPeriodicTile(
                                    element = el,
                                    lang = lang,
                                    isDark = isDark,
                                    states = states,
                                    isMatched = matchedNumbers.contains(el.number),
                                    isSelected = selectedElement?.number == el.number,
                                    animateEntrance = animateEntrance,
                                    enterDelayMs = ((9 + col - 1) * 10L).coerceAtMost(240L),
                                    width = cellWidth,
                                    height = cellHeight,
                                    onClick = { onSelectElement(el) },
                                )
                            } else {
                                Spacer(modifier = Modifier.width(cellWidth).height(cellHeight))
                            }
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                }
            }
        }
    }
}

@Composable
private fun CompactPeriodicTile(
    element: ElementData,
    lang: String,
    isDark: Boolean,
    states: Map<String, StateLocale>,
    isMatched: Boolean,
    isSelected: Boolean,
    animateEntrance: Boolean,
    enterDelayMs: Long,
    width: Dp,
    height: Dp,
    onClick: () -> Unit,
) {
    val palette = categoryPalette(element.category, isDark)
    val stateColor = stateAccentColor(element.state, isDark)
    val sIcon = stateIcon(element.state)
    val stateShort = states[element.state]?.shorts?.get(lang)
        ?: states[element.state]?.shorts?.get("en")
        ?: ""
    val localName = element.displayName(lang)

    val progress = remember(element.number, animateEntrance) {
        Animatable(if (animateEntrance) 0f else 1f)
    }

    LaunchedEffect(element.number, animateEntrance) {
        if (animateEntrance && progress.value < 1f) {
            delay(enterDelayMs)
            progress.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = 320, easing = FastOutSlowInEasing),
            )
        }
    }

    val p = progress.value
    val matchAlpha = if (isMatched) 1f else 0.22f

    Surface(
        shape = RoundedCornerShape(8.dp),
        color = palette.container,
        contentColor = palette.content,
        border = BorderStroke(
            width = if (isSelected) 2.dp else 1.dp,
            color = if (isSelected) MaterialTheme.colorScheme.primary else palette.border,
        ),
        modifier = Modifier
            .width(width)
            .height(height)
            .graphicsLayer {
                alpha = p * matchAlpha
                translationY = (1f - p) * 14f
                val s = 0.92f + (0.08f * p)
                scaleX = s
                scaleY = s
            }
            .clip(RoundedCornerShape(8.dp))
            .clickable(onClick = onClick),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(horizontal = 5.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            // 1. Atomic number + State badge (Icon + Short letter G/S/L)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = element.number.toString(),
                    fontSize = 9.5.sp,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.SemiBold,
                    color = palette.content.copy(alpha = 0.85f),
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(2.dp),
                ) {
                    Icon(
                        imageVector = sIcon,
                        contentDescription = null,
                        tint = stateColor,
                        modifier = Modifier.size(9.dp),
                    )
                    if (stateShort.isNotEmpty()) {
                        Text(
                            text = stateShort,
                            fontSize = 8.5.sp,
                            fontWeight = FontWeight.Bold,
                            color = stateColor,
                        )
                    }
                }
            }

            // 2. Symbol + 3. Element Name
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Text(
                    text = element.symbol,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold,
                    color = palette.content,
                    textAlign = TextAlign.Center,
                    lineHeight = 19.sp,
                )
                Text(
                    text = localName,
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Medium,
                    color = palette.content.copy(alpha = 0.9f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    lineHeight = 11.sp,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            // 4. Atomic Mass
            Text(
                text = element.atomicMass,
                fontSize = 8.sp,
                fontFamily = FontFamily.Monospace,
                color = palette.content.copy(alpha = 0.65f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun SeriesPlaceholderMarker(
    rangeLabel: String,
    shortLabel: String,
    outerDir: LayoutDirection,
    isDark: Boolean,
    isLanthanide: Boolean,
    width: Dp,
    height: Dp,
    onClick: () -> Unit,
) {
    val bg = if (isLanthanide) {
        if (isDark) Color(0xFF271109).copy(alpha = 0.65f) else Color(0xFFFFF7ED)
    } else {
        if (isDark) Color(0xFF28092E).copy(alpha = 0.65f) else Color(0xFFFDF4FF)
    }
    val strokeColor = if (isLanthanide) {
        if (isDark) Color(0xFF9A3412) else Color(0xFFFDBA74)
    } else {
        if (isDark) Color(0xFF86198F) else Color(0xFFF0ABFC)
    }
    val textColor = if (isLanthanide) {
        if (isDark) Color(0xFFFDBA74) else Color(0xFF9A3412)
    } else {
        if (isDark) Color(0xFFF0ABFC) else Color(0xFF86198F)
    }

    Box(
        modifier = Modifier
            .width(width)
            .height(height)
            .clip(RoundedCornerShape(8.dp))
            .background(bg)
            .drawBehind {
                drawRoundRect(
                    color = strokeColor,
                    cornerRadius = CornerRadius(8.dp.toPx(), 8.dp.toPx()),
                    style = Stroke(
                        width = 1.2.dp.toPx(),
                        pathEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 7f), 0f),
                    ),
                )
            }
            .clickable(onClick = onClick)
            .padding(4.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Text(
                text = rangeLabel,
                fontSize = 10.sp,
                fontFamily = FontFamily.Monospace,
                fontWeight = FontWeight.Bold,
                color = textColor,
            )
            CompositionLocalProvider(LocalLayoutDirection provides outerDir) {
                Text(
                    text = shortLabel,
                    fontSize = 9.sp,
                    fontWeight = FontWeight.Medium,
                    color = textColor,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    lineHeight = 11.sp,
                )
            }
        }
    }
}

@Composable
private fun IndexElementCard(
    element: ElementData,
    lang: String,
    isDark: Boolean,
    categories: Map<String, Map<String, String>>,
    states: Map<String, StateLocale>,
    isSelected: Boolean,
    animateEntrance: Boolean,
    enterDelayMs: Long,
    onClick: () -> Unit,
) {
    val palette = categoryPalette(element.category, isDark)
    val stateColor = stateAccentColor(element.state, isDark)
    val sIcon = stateIcon(element.state)
    val loc = element.localized(lang)
    val catLabel = categories[element.category]?.get(lang)
        ?: categories[element.category]?.get("en")
        ?: element.category
    val stateLabel = states[element.state]?.names?.get(lang)
        ?: states[element.state]?.names?.get("en")
        ?: element.state

    val progress = remember(element.number, animateEntrance) {
        Animatable(if (animateEntrance) 0f else 1f)
    }

    LaunchedEffect(element.number, animateEntrance) {
        if (animateEntrance && progress.value < 1f) {
            delay(enterDelayMs)
            progress.animateTo(
                targetValue = 1f,
                animationSpec = tween(durationMillis = 300, easing = FastOutSlowInEasing),
            )
        }
    }

    val p = progress.value

    Surface(
        shape = RoundedCornerShape(14.dp),
        color = palette.container,
        contentColor = palette.content,
        border = BorderStroke(
            width = if (isSelected) 2.dp else 1.dp,
            color = if (isSelected) MaterialTheme.colorScheme.primary else palette.border,
        ),
        modifier = Modifier
            .fillMaxWidth()
            .graphicsLayer {
                alpha = p
                translationY = (1f - p) * 18f
            }
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = element.number.toString(),
                    fontSize = 12.sp,
                    fontFamily = FontFamily.Monospace,
                    fontWeight = FontWeight.Bold,
                    color = palette.content.copy(alpha = 0.8f),
                )
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(
                        imageVector = sIcon,
                        contentDescription = null,
                        tint = stateColor,
                        modifier = Modifier.size(12.dp),
                    )
                    Text(
                        text = stateLabel,
                        fontSize = 11.sp,
                        color = stateColor,
                        fontWeight = FontWeight.Medium,
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.Bottom,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                    Text(
                        text = element.symbol,
                        fontSize = 24.sp,
                        fontWeight = FontWeight.Bold,
                        color = palette.content,
                    )
                }
                Text(
                    text = loc.name,
                    fontSize = 14.sp,
                    fontWeight = FontWeight.SemiBold,
                    color = palette.content,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(0.dp, Color.Transparent),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = catLabel,
                    fontSize = 11.sp,
                    color = palette.content.copy(alpha = 0.78f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = element.atomicMass,
                    fontSize = 11.sp,
                    fontFamily = FontFamily.Monospace,
                    color = palette.content.copy(alpha = 0.78f),
                )
            }
        }
    }
}
