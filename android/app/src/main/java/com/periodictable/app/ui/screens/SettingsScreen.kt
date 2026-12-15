package com.periodictable.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material.icons.filled.History
import androidx.compose.material.icons.filled.Language
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Palette
import androidx.compose.material.icons.filled.PlayCircleOutline
import androidx.compose.material.icons.filled.TableChart
import androidx.compose.material.icons.filled.ViewAgenda
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.periodictable.app.model.LanguageOption
import com.periodictable.app.model.NavBarPosition
import com.periodictable.app.model.StartupDestination
import com.periodictable.app.model.UiStrings

private data class SettingsText(
    val settingsTitle: String,
    val appearanceSection: String,
    val lightOption: String,
    val darkOption: String,
    val languageSection: String,
    val startupSection: String,
    val startupHint: String,
    val resumeLastLabel: String,
    val resumeLastDesc: String,
    val navPosSection: String,
    val navPosHint: String,
    val navBottom: String,
    val navTop: String,
    val navLeft: String,
    val navRight: String,
)

private fun getSettingsText(lang: String, ui: UiStrings): SettingsText = when (lang) {
    "ar" -> SettingsText(
        settingsTitle = "الإعدادات",
        appearanceSection = "المظهر",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "عند فتح التطبيق",
        startupHint = "اختر الصفحة التي تفتح عند تشغيل التطبيق",
        resumeLastLabel = "الاستمرار مكان ما توقفت آخر مرة",
        resumeLastDesc = "يعيد فتح آخر تبويب أو عنصر كنت تتصفحه",
        navPosSection = "مكان شريط التنقل",
        navPosHint = "ضع شريط التنقل في أي جانب من الشاشة",
        navBottom = "الأسفل",
        navTop = "الأعلى",
        navLeft = "اليسار",
        navRight = "اليمين",
    )
    "ja" -> SettingsText(
        settingsTitle = "設定",
        appearanceSection = "外観モード",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "起動時の画面",
        startupHint = "アプリを開いたときに最初に表示する画面を選択",
        resumeLastLabel = "前回の続きから再開",
        resumeLastDesc = "最後に開いていたタブや元素を復元します",
        navPosSection = "ナビゲーションバーの位置",
        navPosHint = "画面の任意の端にナビゲーションバーを配置します",
        navBottom = "下",
        navTop = "上",
        navLeft = "左",
        navRight = "右",
    )
    "zh" -> SettingsText(
        settingsTitle = "设置",
        appearanceSection = "外观主题",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "启动页面",
        startupHint = "选择打开应用时默认显示的页面",
        resumeLastLabel = "从上次离开的位置继续",
        resumeLastDesc = "重新打开上次浏览的标签页或元素",
        navPosSection = "导航栏位置",
        navPosHint = "将导航栏放置在屏幕的任意一侧",
        navBottom = "底部",
        navTop = "顶部",
        navLeft = "左侧",
        navRight = "右侧",
    )
    "fr" -> SettingsText(
        settingsTitle = "Paramètres",
        appearanceSection = "Apparence",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "Au démarrage",
        startupHint = "Choisissez l'écran ouvert au lancement de l'application",
        resumeLastLabel = "Reprendre où vous vous êtes arrêté",
        resumeLastDesc = "Rouvre votre dernier onglet ou élément",
        navPosSection = "Position de la barre de navigation",
        navPosHint = "Placez la barre de navigation sur n'importe quel côté",
        navBottom = "Bas",
        navTop = "Haut",
        navLeft = "Gauche",
        navRight = "Droite",
    )
    "es" -> SettingsText(
        settingsTitle = "Configuración",
        appearanceSection = "Apariencia",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "Al iniciar",
        startupHint = "Elige qué pantalla se abre al iniciar la aplicación",
        resumeLastLabel = "Continuar donde lo dejaste",
        resumeLastDesc = "Vuelve a abrir tu última pestaña o elemento",
        navPosSection = "Posición de la barra de navegación",
        navPosHint = "Coloca la barra de navegación en cualquier lado",
        navBottom = "Abajo",
        navTop = "Arriba",
        navLeft = "Izquierda",
        navRight = "Derecha",
    )
    "de" -> SettingsText(
        settingsTitle = "Einstellungen",
        appearanceSection = "Erscheinungsbild",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "Beim Start",
        startupHint = "Wählen Sie, was beim App-Start geöffnet wird",
        resumeLastLabel = "Dort fortsetzen, wo Sie aufgehört haben",
        resumeLastDesc = "Öffnet Ihren letzten Tab oder Ihr letztes Element erneut",
        navPosSection = "Position der Navigationsleiste",
        navPosHint = "Platzieren Sie die Leiste an einer beliebigen Bildschirmseite",
        navBottom = "Unten",
        navTop = "Oben",
        navLeft = "Links",
        navRight = "Rechts",
    )
    "ru" -> SettingsText(
        settingsTitle = "Настройки",
        appearanceSection = "Оформление",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "При запуске",
        startupHint = "Выберите, что открывать при запуске приложения",
        resumeLastLabel = "Продолжить с того места, где остановились",
        resumeLastDesc = "Повторно открывает последнюю вкладку или элемент",
        navPosSection = "Положение панели навигации",
        navPosHint = "Разместите панель навигации с любой стороны экрана",
        navBottom = "Снизу",
        navTop = "Сверху",
        navLeft = "Слева",
        navRight = "Справа",
    )
    "pt" -> SettingsText(
        settingsTitle = "Configurações",
        appearanceSection = "Aparência",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "Ao iniciar",
        startupHint = "Escolha o que abre quando o aplicativo inicia",
        resumeLastLabel = "Continuar de onde parou",
        resumeLastDesc = "Reabre sua última aba ou elemento",
        navPosSection = "Posição da barra de navegação",
        navPosHint = "Coloque a barra de navegação em qualquer lado da tela",
        navBottom = "Inferior",
        navTop = "Superior",
        navLeft = "Esquerda",
        navRight = "Direita",
    )
    "ko" -> SettingsText(
        settingsTitle = "설정",
        appearanceSection = "테마",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "시작 시 열기",
        startupHint = "앱을 실행할 때 열릴 화면을 선택하세요",
        resumeLastLabel = "마지막으로 본 위치에서 계속하기",
        resumeLastDesc = "마지막으로 열었던 탭 또는 원소를 다시 엽니다",
        navPosSection = "탐색 모음 위치",
        navPosHint = "화면의 원하는 쪽에 탐색 모음을 배치합니다",
        navBottom = "하단",
        navTop = "상단",
        navLeft = "왼쪽",
        navRight = "오른쪽",
    )
    "it" -> SettingsText(
        settingsTitle = "Impostazioni",
        appearanceSection = "Aspetto",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "All'avvio",
        startupHint = "Scegli cosa aprire quando si avvia l'app",
        resumeLastLabel = "Continua da dove avevi interrotto",
        resumeLastDesc = "Riapre l'ultima scheda o elemento",
        navPosSection = "Posizione barra di navigazione",
        navPosHint = "Posiziona la barra su qualsiasi lato dello schermo",
        navBottom = "In basso",
        navTop = "In alto",
        navLeft = "Sinistra",
        navRight = "Destra",
    )
    "hi" -> SettingsText(
        settingsTitle = "सेटिंग्स",
        appearanceSection = "थीम",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "शुरू होने पर",
        startupHint = "ऐप खुलने पर कौन-सा पेज खुले, चुनें",
        resumeLastLabel = "जहाँ छोड़ा था वहीं से जारी रखें",
        resumeLastDesc = "आपका पिछला टैब या तत्व फिर से खोलता है",
        navPosSection = "नेविगेशन बार की स्थिति",
        navPosHint = "स्क्रीन के किसी भी तरफ़ नेविगेशन बार रखें",
        navBottom = "नीचे",
        navTop = "ऊपर",
        navLeft = "बाएँ",
        navRight = "दाएँ",
    )
    else -> SettingsText(
        settingsTitle = "Settings",
        appearanceSection = "Appearance",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "On Startup",
        startupHint = "Choose what opens when the app launches",
        resumeLastLabel = "Continue where I left off",
        resumeLastDesc = "Reopens your last tab or element",
        navPosSection = "Navigation Bar Position",
        navPosHint = "Place the navigation bar on any side of the screen",
        navBottom = "Bottom",
        navTop = "Top",
        navLeft = "Left",
        navRight = "Right",
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    lang: String,
    isDark: Boolean,
    ui: UiStrings,
    languages: List<LanguageOption>,
    startupDestination: StartupDestination,
    navBarPosition: NavBarPosition,
    onBack: () -> Unit,
    onSelectDarkMode: (Boolean) -> Unit,
    onSelectLanguage: (String) -> Unit,
    onSelectStartupDestination: (StartupDestination) -> Unit,
    onSelectNavBarPosition: (NavBarPosition) -> Unit,
) {
    val st = getSettingsText(lang, ui)
    val isRtl = LocalLayoutDirection.current == LayoutDirection.Rtl
    var showLanguagePicker by remember { mutableStateOf(false) }

    val currentLangOpt = languages.find { it.code == lang } ?: languages.first()
    val selectedCardBg = if (isDark) Color(0xFF0A2238) else MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
    val selectedBorder = MaterialTheme.colorScheme.primary
    val cardBg = MaterialTheme.colorScheme.surface
    val cardBorder = MaterialTheme.colorScheme.outline

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            Column {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surface,
                    ),
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                                contentDescription = ui.close,
                            )
                        }
                    },
                    title = {
                        Text(
                            text = st.settingsTitle,
                            fontSize = 18.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    },
                )
                HorizontalDivider(color = MaterialTheme.colorScheme.outline)
            }
        },
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState()),
            contentAlignment = Alignment.TopCenter,
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 600.dp)
                    .fillMaxWidth()
                    .padding(horizontal = 18.dp, vertical = 18.dp)
                    .navigationBarsPadding(),
                verticalArrangement = Arrangement.spacedBy(22.dp),
            ) {
                // 1. Appearance (Light / Dark)
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SettingsSectionHeader(
                        icon = Icons.Filled.Palette,
                        title = st.appearanceSection,
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        SelectableCardTile(
                            label = st.lightOption,
                            selected = !isDark,
                            selectedBg = selectedCardBg,
                            selectedBorder = selectedBorder,
                            unselectedBg = cardBg,
                            unselectedBorder = cardBorder,
                            leading = {
                                Icon(
                                    imageVector = Icons.Filled.LightMode,
                                    contentDescription = null,
                                    tint = if (!isDark) selectedBorder else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp),
                                )
                            },
                            onClick = { onSelectDarkMode(false) },
                            modifier = Modifier.weight(1f),
                        )
                        SelectableCardTile(
                            label = st.darkOption,
                            selected = isDark,
                            selectedBg = selectedCardBg,
                            selectedBorder = selectedBorder,
                            unselectedBg = cardBg,
                            unselectedBorder = cardBorder,
                            leading = {
                                Icon(
                                    imageVector = Icons.Filled.DarkMode,
                                    contentDescription = null,
                                    tint = if (isDark) selectedBorder else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp),
                                )
                            },
                            onClick = { onSelectDarkMode(true) },
                            modifier = Modifier.weight(1f),
                        )
                    }
                }

                // 2. Language (Single compact selector row opening picker dialog)
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SettingsSectionHeader(
                        icon = Icons.Filled.Language,
                        title = st.languageSection,
                    )
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = cardBg,
                        border = BorderStroke(1.dp, cardBorder),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .clickable { showLanguagePicker = true },
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 14.dp, vertical = 14.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(8.dp),
                                    color = MaterialTheme.colorScheme.primaryContainer,
                                ) {
                                    Text(
                                        text = currentLangOpt.shortCode,
                                        fontSize = 11.5.sp,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.onPrimaryContainer,
                                        modifier = Modifier.padding(horizontal = 8.dp, vertical = 5.dp),
                                    )
                                }
                                Text(
                                    text = currentLangOpt.nativeName,
                                    fontSize = 14.5.sp,
                                    fontWeight = FontWeight.Medium,
                                    color = MaterialTheme.colorScheme.onSurface,
                                )
                            }
                            Icon(
                                imageVector = if (isRtl) Icons.Filled.ChevronLeft else Icons.Filled.ChevronRight,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                }

                // 3. On Startup (Unified multi-row card with dividers)
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SettingsSectionHeader(
                        icon = Icons.Filled.PlayCircleOutline,
                        title = st.startupSection,
                        subtitle = st.startupHint,
                    )
                    val startupOptions = listOf(
                        Triple(StartupDestination.TABLE, ui.tableView, Icons.Filled.TableChart),
                        Triple(StartupDestination.CARDS, ui.gridView, Icons.Filled.GridView),
                        Triple(StartupDestination.COMPARE, ui.compareView, Icons.Filled.CompareArrows),
                        Triple(StartupDestination.RESUME_LAST, st.resumeLastLabel, Icons.Filled.History),
                    )
                    Surface(
                        shape = RoundedCornerShape(14.dp),
                        color = cardBg,
                        border = BorderStroke(1.dp, cardBorder),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(modifier = Modifier.fillMaxWidth()) {
                            startupOptions.forEachIndexed { idx, (dest, label, icon) ->
                                if (idx > 0) {
                                    HorizontalDivider(
                                        color = MaterialTheme.colorScheme.outline.copy(alpha = 0.7f),
                                    )
                                }
                                val selected = startupDestination == dest
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(
                                            if (selected) selectedCardBg.copy(alpha = 0.55f) else Color.Transparent
                                        )
                                        .clickable { onSelectStartupDestination(dest) }
                                        .padding(horizontal = 14.dp, vertical = 14.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                ) {
                                    Icon(
                                        imageVector = icon,
                                        contentDescription = null,
                                        tint = if (selected) selectedBorder else MaterialTheme.colorScheme.onSurfaceVariant,
                                        modifier = Modifier.size(18.dp),
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = label,
                                            fontSize = 14.sp,
                                            fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal,
                                            color = MaterialTheme.colorScheme.onSurface,
                                        )
                                        if (dest == StartupDestination.RESUME_LAST) {
                                            Text(
                                                text = st.resumeLastDesc,
                                                fontSize = 11.5.sp,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            )
                                        }
                                    }
                                    CustomRadioIndicator(
                                        selected = selected,
                                        activeColor = selectedBorder,
                                        inactiveBorder = MaterialTheme.colorScheme.outlineVariant,
                                    )
                                }
                            }
                        }
                    }
                }

                // 4. Navigation Bar Position (2x2 clean grid: Top/Bottom, Right/Left)
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    SettingsSectionHeader(
                        icon = Icons.Filled.ViewAgenda,
                        title = st.navPosSection,
                        subtitle = st.navPosHint,
                    )
                    val positions = listOf(
                        NavBarPosition.TOP to st.navTop,
                        NavBarPosition.BOTTOM to st.navBottom,
                        NavBarPosition.RIGHT to st.navRight,
                        NavBarPosition.LEFT to st.navLeft,
                    )
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        for (pair in positions.chunked(2)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                pair.forEach { (pos, label) ->
                                    val selected = navBarPosition == pos
                                    SelectableCardTile(
                                        label = label,
                                        selected = selected,
                                        selectedBg = selectedCardBg,
                                        selectedBorder = selectedBorder,
                                        unselectedBg = cardBg,
                                        unselectedBorder = cardBorder,
                                        leading = {
                                            NavPositionWireframe(
                                                position = pos,
                                                selected = selected,
                                            )
                                        },
                                        onClick = { onSelectNavBarPosition(pos) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showLanguagePicker) {
        SettingsLanguagePickerDialog(
            languages = languages,
            selectedCode = lang,
            title = st.languageSection,
            closeLabel = ui.close,
            onSelect = { code ->
                onSelectLanguage(code)
                showLanguagePicker = false
            },
            onDismiss = { showLanguagePicker = false },
        )
    }
}

@Composable
private fun SettingsSectionHeader(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
) {
    Column(verticalArrangement = Arrangement.spacedBy(3.dp)) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = title,
                fontSize = 14.sp,
                fontWeight = FontWeight.SemiBold,
                color = MaterialTheme.colorScheme.onBackground,
            )
        }
        if (subtitle != null) {
            Text(
                text = subtitle,
                fontSize = 12.sp,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

@Composable
private fun SelectableCardTile(
    label: String,
    selected: Boolean,
    selectedBg: Color,
    selectedBorder: Color,
    unselectedBg: Color,
    unselectedBorder: Color,
    leading: @Composable () -> Unit,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(14.dp),
        color = if (selected) selectedBg else unselectedBg,
        border = BorderStroke(
            width = if (selected) 1.5.dp else 1.dp,
            color = if (selected) selectedBorder else unselectedBorder,
        ),
        modifier = modifier
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 14.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
                modifier = Modifier.weight(1f),
            ) {
                leading()
                Text(
                    text = label,
                    fontSize = 13.5.sp,
                    fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Medium,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (selected) {
                Icon(
                    imageVector = Icons.Filled.CheckCircle,
                    contentDescription = null,
                    tint = selectedBorder,
                    modifier = Modifier.size(18.dp),
                )
            }
        }
    }
}

@Composable
private fun CustomRadioIndicator(
    selected: Boolean,
    activeColor: Color,
    inactiveBorder: Color,
) {
    Box(
        modifier = Modifier
            .size(18.dp)
            .clip(CircleShape)
            .border(
                width = if (selected) 2.dp else 1.5.dp,
                color = if (selected) activeColor else inactiveBorder,
                shape = CircleShape,
            ),
        contentAlignment = Alignment.Center,
    ) {
        if (selected) {
            Box(
                modifier = Modifier
                    .size(9.dp)
                    .clip(CircleShape)
                    .background(activeColor)
            )
        }
    }
}

@Composable
private fun NavPositionWireframe(
    position: NavBarPosition,
    selected: Boolean,
) {
    val barColor = if (selected) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.65f)
    }
    val borderColor = if (selected) {
        MaterialTheme.colorScheme.primary.copy(alpha = 0.7f)
    } else {
        MaterialTheme.colorScheme.outlineVariant
    }

    Surface(
        shape = RoundedCornerShape(5.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.2.dp, borderColor),
        modifier = Modifier.size(26.dp),
    ) {
        Box(modifier = Modifier.fillMaxSize().padding(2.5.dp)) {
            when (position) {
                NavBarPosition.BOTTOM -> {
                    Box(
                        modifier = Modifier
                            .align(Alignment.BottomCenter)
                            .fillMaxWidth()
                            .height(5.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(barColor)
                    )
                }
                NavBarPosition.TOP -> {
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .fillMaxWidth()
                            .height(5.dp)
                            .clip(RoundedCornerShape(2.dp))
                            .background(barColor)
                    )
                }
                NavBarPosition.LEFT -> {
                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterStart)
                            .width(5.dp)
                            .fillMaxHeight()
                            .clip(RoundedCornerShape(2.dp))
                            .background(barColor)
                    )
                }
                NavBarPosition.RIGHT -> {
                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterEnd)
                            .width(5.dp)
                            .fillMaxHeight()
                            .clip(RoundedCornerShape(2.dp))
                            .background(barColor)
                    )
                }
            }
        }
    }
}

@Composable
private fun SettingsLanguagePickerDialog(
    languages: List<LanguageOption>,
    selectedCode: String,
    title: String,
    closeLabel: String,
    onSelect: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            modifier = Modifier
                .fillMaxWidth()
                .heightIn(max = 520.dp),
        ) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = title,
                    fontSize = 17.sp,
                    fontWeight = FontWeight.Bold,
                    color = MaterialTheme.colorScheme.onSurface,
                )

                LazyColumn(
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(max = 380.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    items(languages, key = { it.code }) { option ->
                        val isSelected = option.code == selectedCode
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (isSelected) {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                            } else {
                                Color.Transparent
                            },
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { onSelect(option.code) },
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp, vertical = 11.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                                ) {
                                    Text(
                                        text = option.shortCode,
                                        fontSize = 11.5.sp,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        color = MaterialTheme.colorScheme.primary,
                                    )
                                    Text(
                                        text = option.nativeName,
                                        fontSize = 14.sp,
                                        fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Medium,
                                        color = MaterialTheme.colorScheme.onSurface,
                                    )
                                }
                                if (isSelected) {
                                    Icon(
                                        imageVector = Icons.Filled.Check,
                                        contentDescription = null,
                                        tint = MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(18.dp),
                                    )
                                }
                            }
                        }
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.End,
                ) {
                    TextButton(onClick = onDismiss) {
                        Text(closeLabel)
                    }
                }
            }
        }
    }
}
