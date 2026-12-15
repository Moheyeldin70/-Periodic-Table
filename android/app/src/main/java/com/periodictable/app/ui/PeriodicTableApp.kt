package com.periodictable.app.ui

import androidx.activity.compose.BackHandler
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.Science
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.periodictable.app.data.ElementRepository
import com.periodictable.app.model.AppTab
import com.periodictable.app.model.NavBarPosition
import com.periodictable.app.model.PeriodicBundle
import com.periodictable.app.model.StartupDestination
import com.periodictable.app.model.UiStrings
import com.periodictable.app.ui.components.LaunchIntroOverlay
import com.periodictable.app.ui.screens.CompareScreen
import com.periodictable.app.ui.screens.ElementDetailScreen
import com.periodictable.app.ui.screens.PeriodicTableScreen
import com.periodictable.app.ui.screens.SettingsScreen
import com.periodictable.app.ui.theme.PeriodicTableTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

private enum class RootOverlay {
    MAIN,
    DETAIL,
    SETTINGS,
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PeriodicTableApp(
    onDarkThemeChanged: (Boolean) -> Unit,
    onBundleReady: () -> Unit,
) {
    val context = LocalContext.current

    val bundleState by produceState<PeriodicBundle?>(initialValue = null) {
        value = withContext(Dispatchers.IO) {
            ElementRepository.loadBundle(context)
        }
        onBundleReady()
    }

    val bundle = bundleState
    if (bundle == null) {
        PeriodicTableTheme(darkTheme = ElementRepository.getInitialDarkMode(context)) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(MaterialTheme.colorScheme.background),
                contentAlignment = Alignment.Center,
            ) {
                CircularProgressIndicator()
            }
        }
        return
    }

    val supportedCodes = remember(bundle) { bundle.languages.map { it.code }.toSet() }
    var lang by rememberSaveable {
        mutableStateOf(ElementRepository.getInitialLanguage(context, supportedCodes))
    }
    var isDark by rememberSaveable {
        mutableStateOf(ElementRepository.getInitialDarkMode(context))
    }
    var startupDestination by rememberSaveable {
        mutableStateOf(ElementRepository.getStartupDestination(context))
    }
    var navBarPosition by rememberSaveable {
        mutableStateOf(ElementRepository.getNavBarPosition(context))
    }

    val initialPair = remember { ElementRepository.getLastComparePair(context) }
    val initialTab = remember {
        when (ElementRepository.getStartupDestination(context)) {
            StartupDestination.TABLE -> AppTab.TABLE
            StartupDestination.CARDS -> AppTab.CARDS
            StartupDestination.COMPARE -> AppTab.COMPARE
            StartupDestination.RESUME_LAST -> ElementRepository.getLastTab(context)
        }
    }
    val initialElement = remember {
        if (ElementRepository.getStartupDestination(context) == StartupDestination.RESUME_LAST) {
            ElementRepository.getLastElementNumber(context)
        } else {
            null
        }
    }

    var currentTab by rememberSaveable { mutableStateOf(initialTab) }
    var selectedElementNumber by rememberSaveable { mutableStateOf(initialElement) }
    var compareNumA by rememberSaveable { mutableIntStateOf(initialPair.first) }
    var compareNumB by rememberSaveable { mutableIntStateOf(initialPair.second) }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var selectedState by rememberSaveable { mutableStateOf<String?>(null) }
    var selectedCategory by rememberSaveable { mutableStateOf<String?>(null) }
    var showSettings by rememberSaveable { mutableStateOf(false) }

    var showLaunchIntro by rememberSaveable { mutableStateOf(true) }
    var animateEntrance by rememberSaveable { mutableStateOf(true) }

    LaunchedEffect(isDark) {
        onDarkThemeChanged(isDark)
    }

    LaunchedEffect(currentTab, selectedElementNumber, compareNumA, compareNumB) {
        ElementRepository.saveLastSession(
            context = context,
            tab = currentTab,
            elementNumber = selectedElementNumber,
            compareA = compareNumA,
            compareB = compareNumB,
        )
    }

    LaunchedEffect(showLaunchIntro) {
        if (!showLaunchIntro && animateEntrance) {
            delay(850L)
            animateEntrance = false
        }
    }

    val ui = bundle.ui[lang] ?: bundle.ui["en"]!!
    val currentLanguageOption = bundle.languages.find { it.code == lang } ?: bundle.languages.first()
    val isRtl = currentLanguageOption.isRtl
    val layoutDirection = if (isRtl) LayoutDirection.Rtl else LayoutDirection.Ltr

    val byNumber = remember(bundle.elements) { bundle.elements.associateBy { it.number } }
    val selectedElement = selectedElementNumber?.let { byNumber[it] }
    val compareElementA = byNumber[compareNumA] ?: bundle.elements.first()
    val compareElementB = byNumber[compareNumB] ?: bundle.elements.drop(1).firstOrNull() ?: bundle.elements.first()

    val matchedNumbers = remember(bundle.elements, searchQuery, selectedState, selectedCategory, lang) {
        bundle.elements.asSequence()
            .filter { el ->
                val stateOk = selectedState == null || el.state == selectedState
                val catOk = selectedCategory == null || el.category == selectedCategory
                val queryOk = searchQuery.isBlank() || el.matchesQuery(searchQuery, lang)
                stateOk && catOk && queryOk
            }
            .map { it.number }
            .toSet()
    }

    // Native Android Back Button: Settings -> Element Detail -> Secondary Tabs -> Exit App
    BackHandler(
        enabled = showSettings || selectedElement != null || currentTab != AppTab.TABLE
    ) {
        when {
            showSettings -> showSettings = false
            selectedElement != null -> selectedElementNumber = null
            currentTab != AppTab.TABLE -> currentTab = AppTab.TABLE
        }
    }

    val activeScreen = when {
        showSettings -> RootOverlay.SETTINGS
        selectedElement != null -> RootOverlay.DETAIL
        else -> RootOverlay.MAIN
    }

    CompositionLocalProvider(LocalLayoutDirection provides layoutDirection) {
        PeriodicTableTheme(darkTheme = isDark) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(MaterialTheme.colorScheme.background)
            ) {
                AnimatedContent(
                    targetState = activeScreen,
                    transitionSpec = {
                        if (targetState != RootOverlay.MAIN && initialState == RootOverlay.MAIN) {
                            (slideInHorizontally(tween(260, easing = FastOutSlowInEasing)) { fullWidth ->
                                if (isRtl) -fullWidth / 4 else fullWidth / 4
                            } + fadeIn(tween(220)))
                                .togetherWith(fadeOut(tween(180)))
                        } else if (targetState == RootOverlay.MAIN && initialState != RootOverlay.MAIN) {
                            fadeIn(tween(220))
                                .togetherWith(
                                    slideOutHorizontally(tween(220, easing = FastOutSlowInEasing)) { fullWidth ->
                                        if (isRtl) -fullWidth / 4 else fullWidth / 4
                                    } + fadeOut(tween(180))
                                )
                        } else {
                            fadeIn(tween(180)) togetherWith fadeOut(tween(140))
                        }
                    },
                    label = "rootScreenTransition",
                ) { screen ->
                    when (screen) {
                        RootOverlay.SETTINGS -> {
                            SettingsScreen(
                                lang = lang,
                                isDark = isDark,
                                ui = ui,
                                languages = bundle.languages,
                                startupDestination = startupDestination,
                                navBarPosition = navBarPosition,
                                onBack = { showSettings = false },
                                onSelectDarkMode = { dark ->
                                    isDark = dark
                                    ElementRepository.saveDarkMode(context, dark)
                                },
                                onSelectLanguage = { chosenCode ->
                                    lang = chosenCode
                                    ElementRepository.saveLanguage(context, chosenCode)
                                },
                                onSelectStartupDestination = { dest ->
                                    startupDestination = dest
                                    ElementRepository.saveStartupDestination(context, dest)
                                },
                                onSelectNavBarPosition = { pos ->
                                    navBarPosition = pos
                                    ElementRepository.saveNavBarPosition(context, pos)
                                },
                            )
                        }

                        RootOverlay.DETAIL -> {
                            val detailEl = selectedElement
                            if (detailEl != null) {
                                ElementDetailScreen(
                                    element = detailEl,
                                    lang = lang,
                                    isRtl = isRtl,
                                    isDark = isDark,
                                    ui = ui,
                                    categories = bundle.categories,
                                    states = bundle.states,
                                    onBack = { selectedElementNumber = null },
                                    onNavigate = { targetNum -> selectedElementNumber = targetNum },
                                    onCompareElement = { el ->
                                        compareNumA = el.number
                                        if (compareNumB == el.number) {
                                            compareNumB = if (el.number < 118) el.number + 1 else 1
                                        }
                                        selectedElementNumber = null
                                        currentTab = AppTab.COMPARE
                                    },
                                )
                            }
                        }

                        RootOverlay.MAIN -> {
                            Scaffold(
                                containerColor = MaterialTheme.colorScheme.background,
                                topBar = {
                                    TopAppBar(
                                        colors = TopAppBarDefaults.topAppBarColors(
                                            containerColor = MaterialTheme.colorScheme.surface,
                                        ),
                                        navigationIcon = {
                                            Box(
                                                modifier = Modifier
                                                    .padding(start = 12.dp, end = 6.dp)
                                                    .size(36.dp)
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(MaterialTheme.colorScheme.primaryContainer),
                                                contentAlignment = Alignment.Center,
                                            ) {
                                                Icon(
                                                    imageVector = Icons.Filled.Science,
                                                    contentDescription = null,
                                                    tint = MaterialTheme.colorScheme.onPrimaryContainer,
                                                    modifier = Modifier.size(20.dp),
                                                )
                                            }
                                        },
                                        title = {
                                            Column {
                                                Text(
                                                    text = ui.appTitle,
                                                    fontSize = 17.sp,
                                                    fontWeight = FontWeight.Bold,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                                Text(
                                                    text = ui.appSubtitle,
                                                    fontSize = 11.sp,
                                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                                    maxLines = 1,
                                                    overflow = TextOverflow.Ellipsis,
                                                )
                                            }
                                        },
                                        actions = {
                                            IconButton(onClick = { showSettings = true }) {
                                                Icon(
                                                    imageVector = Icons.Filled.Settings,
                                                    contentDescription = "Settings",
                                                )
                                            }
                                        },
                                    )
                                },
                                bottomBar = {
                                    if (navBarPosition == NavBarPosition.BOTTOM) {
                                        BottomNavBar(
                                            currentTab = currentTab,
                                            ui = ui,
                                            onSelectTab = { currentTab = it },
                                        )
                                    }
                                },
                            ) { innerPadding ->
                                Column(
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .padding(innerPadding),
                                ) {
                                    if (navBarPosition == NavBarPosition.TOP) {
                                        TopNavTabBar(
                                            currentTab = currentTab,
                                            ui = ui,
                                            onSelectTab = { currentTab = it },
                                        )
                                    }

                                    // Use explicit LTR outer row for physical Left/Right rail placement
                                    CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Ltr) {
                                        Row(
                                            modifier = Modifier
                                                .fillMaxWidth()
                                                .weight(1f),
                                        ) {
                                            if (navBarPosition == NavBarPosition.LEFT) {
                                                SideNavRail(
                                                    currentTab = currentTab,
                                                    ui = ui,
                                                    outerDirection = layoutDirection,
                                                    onSelectTab = { currentTab = it },
                                                )
                                                VerticalDivider(color = MaterialTheme.colorScheme.outline)
                                            }

                                            CompositionLocalProvider(LocalLayoutDirection provides layoutDirection) {
                                                Box(
                                                    modifier = Modifier
                                                        .weight(1f)
                                                        .fillMaxHeight(),
                                                ) {
                                                    AnimatedContent(
                                                        targetState = currentTab,
                                                        transitionSpec = {
                                                            fadeIn(tween(180)) togetherWith fadeOut(tween(140))
                                                        },
                                                        label = "tabTransition",
                                                    ) { tab ->
                                                        when (tab) {
                                                            AppTab.TABLE, AppTab.CARDS -> {
                                                                PeriodicTableScreen(
                                                                    elements = bundle.elements,
                                                                    matchedNumbers = matchedNumbers,
                                                                    selectedElement = selectedElement,
                                                                    lang = lang,
                                                                    isDark = isDark,
                                                                    ui = ui,
                                                                    categories = bundle.categories,
                                                                    states = bundle.states,
                                                                    searchQuery = searchQuery,
                                                                    onSearchChange = { searchQuery = it },
                                                                    selectedState = selectedState,
                                                                    onStateChange = { selectedState = it },
                                                                    selectedCategory = selectedCategory,
                                                                    onCategoryChange = { selectedCategory = it },
                                                                    onClearFilters = {
                                                                        searchQuery = ""
                                                                        selectedState = null
                                                                        selectedCategory = null
                                                                    },
                                                                    viewMode = tab,
                                                                    animateEntrance = animateEntrance && !showLaunchIntro,
                                                                    onSelectElement = { el -> selectedElementNumber = el.number },
                                                                )
                                                            }
                                                            AppTab.COMPARE -> {
                                                                CompareScreen(
                                                                    elements = bundle.elements,
                                                                    elementA = compareElementA,
                                                                    elementB = compareElementB,
                                                                    lang = lang,
                                                                    isDark = isDark,
                                                                    ui = ui,
                                                                    categories = bundle.categories,
                                                                    states = bundle.states,
                                                                    onChangeA = { el -> compareNumA = el.number },
                                                                    onChangeB = { el -> compareNumB = el.number },
                                                                    onSwap = {
                                                                        val tmp = compareNumA
                                                                        compareNumA = compareNumB
                                                                        compareNumB = tmp
                                                                    },
                                                                    onInspectElement = { el -> selectedElementNumber = el.number },
                                                                )
                                                            }
                                                        }
                                                    }
                                                }
                                            }

                                            if (navBarPosition == NavBarPosition.RIGHT) {
                                                VerticalDivider(color = MaterialTheme.colorScheme.outline)
                                                SideNavRail(
                                                    currentTab = currentTab,
                                                    ui = ui,
                                                    outerDirection = layoutDirection,
                                                    onSelectTab = { currentTab = it },
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                if (showLaunchIntro) {
                    LaunchIntroOverlay(
                        title = ui.appTitle,
                        subtitle = ui.appSubtitle,
                        isDark = isDark,
                        onFinished = { showLaunchIntro = false },
                    )
                }
            }
        }
    }
}

@Composable
private fun BottomNavBar(
    currentTab: AppTab,
    ui: UiStrings,
    onSelectTab: (AppTab) -> Unit,
) {
    NavigationBar(containerColor = MaterialTheme.colorScheme.surface) {
        NavigationBarItem(
            selected = currentTab == AppTab.TABLE,
            onClick = { onSelectTab(AppTab.TABLE) },
            icon = { Icon(Icons.Filled.TableChart, contentDescription = ui.tableView) },
            label = { Text(ui.tableView, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        )
        NavigationBarItem(
            selected = currentTab == AppTab.CARDS,
            onClick = { onSelectTab(AppTab.CARDS) },
            icon = { Icon(Icons.Filled.GridView, contentDescription = ui.gridView) },
            label = { Text(ui.gridView, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        )
        NavigationBarItem(
            selected = currentTab == AppTab.COMPARE,
            onClick = { onSelectTab(AppTab.COMPARE) },
            icon = { Icon(Icons.Filled.CompareArrows, contentDescription = ui.compareView) },
            label = { Text(ui.compareView, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        )
    }
}

@Composable
private fun TopNavTabBar(
    currentTab: AppTab,
    ui: UiStrings,
    onSelectTab: (AppTab) -> Unit,
) {
    val items = listOf(
        Triple(AppTab.TABLE, ui.tableView, Icons.Filled.TableChart),
        Triple(AppTab.CARDS, ui.gridView, Icons.Filled.GridView),
        Triple(AppTab.COMPARE, ui.compareView, Icons.Filled.CompareArrows),
    )

    Surface(color = MaterialTheme.colorScheme.surface) {
        Column(modifier = Modifier.fillMaxWidth()) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 10.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                items.forEach { (tab, label, icon) ->
                    val active = currentTab == tab
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = if (active) {
                            MaterialTheme.colorScheme.primaryContainer
                        } else {
                            MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f)
                        },
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { onSelectTab(tab) },
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 8.dp, vertical = 9.dp),
                            horizontalArrangement = Arrangement.Center,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Icon(
                                imageVector = icon,
                                contentDescription = label,
                                tint = if (active) {
                                    MaterialTheme.colorScheme.onPrimaryContainer
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                },
                                modifier = Modifier.size(16.dp),
                            )
                            Text(
                                text = " $label",
                                fontSize = 12.sp,
                                fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                                color = if (active) {
                                    MaterialTheme.colorScheme.onPrimaryContainer
                                } else {
                                    MaterialTheme.colorScheme.onSurfaceVariant
                                },
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
            HorizontalDivider(color = MaterialTheme.colorScheme.outline)
        }
    }
}

@Composable
private fun SideNavRail(
    currentTab: AppTab,
    ui: UiStrings,
    outerDirection: LayoutDirection,
    onSelectTab: (AppTab) -> Unit,
) {
    CompositionLocalProvider(LocalLayoutDirection provides outerDirection) {
        NavigationRail(
            containerColor = MaterialTheme.colorScheme.surface,
        ) {
            NavigationRailItem(
                selected = currentTab == AppTab.TABLE,
                onClick = { onSelectTab(AppTab.TABLE) },
                icon = { Icon(Icons.Filled.TableChart, contentDescription = ui.tableView) },
                label = { Text(ui.tableView, fontSize = 10.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
            NavigationRailItem(
                selected = currentTab == AppTab.CARDS,
                onClick = { onSelectTab(AppTab.CARDS) },
                icon = { Icon(Icons.Filled.GridView, contentDescription = ui.gridView) },
                label = { Text(ui.gridView, fontSize = 10.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
            NavigationRailItem(
                selected = currentTab == AppTab.COMPARE,
                onClick = { onSelectTab(AppTab.COMPARE) },
                icon = { Icon(Icons.Filled.CompareArrows, contentDescription = ui.compareView) },
                label = { Text(ui.compareView, fontSize = 10.sp, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            )
        }
    }
}
