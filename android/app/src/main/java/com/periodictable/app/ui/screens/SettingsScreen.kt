package com.periodictable.app.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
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
import androidx.compose.material3.RadioButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
        startupSection = "الشاشة عند فتح التطبيق",
        startupHint = "اختر الصفحة التي يبدأ بها التطبيق عند التشغيل",
        resumeLastLabel = "الاستمرار مكان ما توقفت آخر مرة",
        resumeLastDesc = "يعود تلقائياً لآخر تبويب أو عنصر كنت تتصفحه",
        navPosSection = "مكان شريط التنقل",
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
        resumeLastDesc = "最後に開いていたタブや元素を自動的に復元します",
        navPosSection = "ナビゲーションバーの位置",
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
        resumeLastDesc = "自动恢复上次浏览的标签页或元素详情",
        navPosSection = "导航栏位置",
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
        startupSection = "Page de démarrage",
        startupHint = "Choisissez l'écran affiché à l'ouverture de l'application",
        resumeLastLabel = "Reprendre où vous vous êtes arrêté",
        resumeLastDesc = "Rouvre le dernier onglet ou élément consulté",
        navPosSection = "Position de la barre de navigation",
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
        startupSection = "Pantalla de inicio",
        startupHint = "Elige qué pantalla abrir al iniciar la aplicación",
        resumeLastLabel = "Continuar donde lo dejaste",
        resumeLastDesc = "Restaura la última pestaña o elemento que estabas viendo",
        navPosSection = "Posición de la barra de navegación",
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
        startupSection = "Startseite",
        startupHint = "Wählen Sie die Ansicht beim Öffnen der App",
        resumeLastLabel = "Dort fortsetzen, wo Sie aufgehört haben",
        resumeLastDesc = "Stellt den zuletzt geöffneten Tab oder das Element wieder her",
        navPosSection = "Position der Navigationsleiste",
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
        startupSection = "Стартовый экран",
        startupHint = "Выберите, что открывать при запуске приложения",
        resumeLastLabel = "Продолжить с того места, где остановились",
        resumeLastDesc = "Автоматически открывает последнюю вкладку или элемент",
        navPosSection = "Положение панели навигации",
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
        startupSection = "Tela inicial",
        startupHint = "Escolha qual tela abrir ao iniciar o aplicativo",
        resumeLastLabel = "Continuar de onde parou",
        resumeLastDesc = "Restaura a última aba ou elemento visualizado",
        navPosSection = "Posição da barra de navegação",
        navBottom = "Inferior",
        navTop = "Superior",
        navLeft = "Esquerda",
        navRight = "Direita",
    )
    "ko" -> SettingsText(
        settingsTitle = "설정",
        appearanceSection = "화면 테마",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "시작 화면",
        startupHint = "앱을 열 때 처음 표시할 화면을 선택하세요",
        resumeLastLabel = "마지막으로 본 위치에서 계속하기",
        resumeLastDesc = "이전에 보던 탭이나 원소 화면으로 바로 이동합니다",
        navPosSection = "탐색 모음 위치",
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
        startupSection = "Schermata iniziale",
        startupHint = "Scegli cosa aprire all'avvio dell'app",
        resumeLastLabel = "Continua da dove avevi interrotto",
        resumeLastDesc = "Ripristina l'ultima scheda o elemento visualizzato",
        navPosSection = "Posizione barra di navigazione",
        navBottom = "In basso",
        navTop = "In alto",
        navLeft = "Sinistra",
        navRight = "Destra",
    )
    "hi" -> SettingsText(
        settingsTitle = "सेटिंग्स",
        appearanceSection = "थीम मोड",
        lightOption = ui.lightMode,
        darkOption = ui.darkMode,
        languageSection = ui.languageLabel,
        startupSection = "स्टार्टअप स्क्रीन",
        startupHint = "ऐप खोलने पर कौन-सा पेज खुले, चुनें",
        resumeLastLabel = "जहाँ छोड़ा था वहीं से जारी रखें",
        resumeLastDesc = "पिछली बार खोला गया टैब या तत्व अपने आप खुलता है",
        navPosSection = "नेविगेशन बार की स्थिति",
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
        startupSection = "On App Launch",
        startupHint = "Choose which screen opens when the app starts",
        resumeLastLabel = "Continue where I left off",
        resumeLastDesc = "Automatically restores your last tab or element detail",
        navPosSection = "Navigation Bar Position",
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

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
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
                        fontWeight = FontWeight.Bold,
                    )
                },
            )
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 14.dp)
                .navigationBarsPadding(),
            verticalArrangement = Arrangement.spacedBy(18.dp),
        ) {
            // 1. Appearance (Light / Dark)
            SettingsSectionCard(
                icon = Icons.Filled.Palette,
                title = st.appearanceSection,
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    ThemeOptionCard(
                        label = st.lightOption,
                        icon = Icons.Filled.LightMode,
                        selected = !isDark,
                        onClick = { onSelectDarkMode(false) },
                        modifier = Modifier.weight(1f),
                    )
                    ThemeOptionCard(
                        label = st.darkOption,
                        icon = Icons.Filled.DarkMode,
                        selected = isDark,
                        onClick = { onSelectDarkMode(true) },
                        modifier = Modifier.weight(1f),
                    )
                }
            }

            // 2. Startup Destination (Including Continue Where I Left Off)
            SettingsSectionCard(
                icon = Icons.Filled.PlayCircleOutline,
                title = st.startupSection,
                subtitle = st.startupHint,
            ) {
                val options = listOf(
                    Triple(StartupDestination.TABLE, ui.tableView, Icons.Filled.TableChart),
                    Triple(StartupDestination.CARDS, ui.gridView, Icons.Filled.GridView),
                    Triple(StartupDestination.COMPARE, ui.compareView, Icons.Filled.CompareArrows),
                    Triple(StartupDestination.RESUME_LAST, st.resumeLastLabel, Icons.Filled.History),
                )

                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    options.forEach { (dest, label, icon) ->
                        val selected = startupDestination == dest
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (selected) {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.55f)
                            } else {
                                MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f)
                            },
                            border = BorderStroke(
                                width = if (selected) 1.5.dp else 1.dp,
                                color = if (selected) {
                                    MaterialTheme.colorScheme.primary
                                } else {
                                    MaterialTheme.colorScheme.outline
                                },
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { onSelectStartupDestination(dest) },
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Icon(
                                    imageVector = icon,
                                    contentDescription = null,
                                    tint = if (selected) {
                                        MaterialTheme.colorScheme.primary
                                    } else {
                                        MaterialTheme.colorScheme.onSurfaceVariant
                                    },
                                    modifier = Modifier.size(20.dp),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = label,
                                        fontSize = 14.sp,
                                        fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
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
                                RadioButton(
                                    selected = selected,
                                    onClick = { onSelectStartupDestination(dest) },
                                )
                            }
                        }
                    }
                }
            }

            // 3. Navigation Bar Position
            SettingsSectionCard(
                icon = Icons.Filled.ViewAgenda,
                title = st.navPosSection,
            ) {
                val positions = listOf(
                    NavBarPosition.BOTTOM to st.navBottom,
                    NavBarPosition.TOP to st.navTop,
                    NavBarPosition.LEFT to st.navLeft,
                    NavBarPosition.RIGHT to st.navRight,
                )

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (pair in positions.chunked(2)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            pair.forEach { (pos, label) ->
                                val selected = navBarPosition == pos
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = if (selected) {
                                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.6f)
                                    } else {
                                        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f)
                                    },
                                    border = BorderStroke(
                                        width = if (selected) 1.5.dp else 1.dp,
                                        color = if (selected) {
                                            MaterialTheme.colorScheme.primary
                                        } else {
                                            MaterialTheme.colorScheme.outline
                                        },
                                    ),
                                    modifier = Modifier
                                        .weight(1f)
                                        .clip(RoundedCornerShape(12.dp))
                                        .clickable { onSelectNavBarPosition(pos) },
                                ) {
                                    Row(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .padding(horizontal = 12.dp, vertical = 12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                                    ) {
                                        NavPositionWireframe(
                                            position = pos,
                                            selected = selected,
                                        )
                                        Text(
                                            text = label,
                                            fontSize = 13.5.sp,
                                            fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                            color = MaterialTheme.colorScheme.onSurface,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                            modifier = Modifier.weight(1f),
                                        )
                                        if (selected) {
                                            Icon(
                                                imageVector = Icons.Filled.Check,
                                                contentDescription = null,
                                                tint = MaterialTheme.colorScheme.primary,
                                                modifier = Modifier.size(16.dp),
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // 4. Language (12 Languages)
            SettingsSectionCard(
                icon = Icons.Filled.Language,
                title = st.languageSection,
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    languages.forEachIndexed { idx, option ->
                        if (idx > 0) {
                            HorizontalDivider(
                                color = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f),
                            )
                        }
                        val selected = option.code == lang
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(
                                    if (selected) {
                                        MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.45f)
                                    } else {
                                        MaterialTheme.colorScheme.surface
                                    }
                                )
                                .clickable { onSelectLanguage(option.code) }
                                .padding(horizontal = 12.dp, vertical = 11.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Surface(
                                    shape = RoundedCornerShape(6.dp),
                                    color = if (selected) {
                                        MaterialTheme.colorScheme.primary
                                    } else {
                                        MaterialTheme.colorScheme.surfaceVariant
                                    },
                                ) {
                                    Text(
                                        text = option.shortCode,
                                        fontSize = 11.sp,
                                        fontFamily = FontFamily.Monospace,
                                        fontWeight = FontWeight.Bold,
                                        color = if (selected) {
                                            MaterialTheme.colorScheme.onPrimary
                                        } else {
                                            MaterialTheme.colorScheme.onSurfaceVariant
                                        },
                                        modifier = Modifier.padding(horizontal = 6.dp, vertical = 2.dp),
                                    )
                                }
                                Text(
                                    text = option.nativeName,
                                    fontSize = 14.sp,
                                    fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                                    color = MaterialTheme.colorScheme.onSurface,
                                )
                            }
                            if (selected) {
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
        }
    }
}

@Composable
private fun SettingsSectionCard(
    icon: ImageVector,
    title: String,
    subtitle: String? = null,
    content: @Composable () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(19.dp),
                    )
                    Text(
                        text = title,
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = MaterialTheme.colorScheme.onSurface,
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
            content()
        }
    }
}

@Composable
private fun ThemeOptionCard(
    label: String,
    icon: ImageVector,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Surface(
        shape = RoundedCornerShape(12.dp),
        color = if (selected) {
            MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.65f)
        } else {
            MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.35f)
        },
        border = BorderStroke(
            width = if (selected) 1.5.dp else 1.dp,
            color = if (selected) {
                MaterialTheme.colorScheme.primary
            } else {
                MaterialTheme.colorScheme.outline
            },
        ),
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .clickable(onClick = onClick),
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (selected) {
                    MaterialTheme.colorScheme.primary
                } else {
                    MaterialTheme.colorScheme.onSurfaceVariant
                },
                modifier = Modifier.size(18.dp),
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = label,
                fontSize = 13.5.sp,
                fontWeight = if (selected) FontWeight.Bold else FontWeight.Medium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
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
        MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
    }
    val borderColor = if (selected) {
        MaterialTheme.colorScheme.primary
    } else {
        MaterialTheme.colorScheme.outlineVariant
    }

    Surface(
        shape = RoundedCornerShape(5.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.2.dp, borderColor),
        modifier = Modifier.size(width = 24.dp, height = 24.dp),
    ) {
        Box(modifier = Modifier.fillMaxSize().padding(2.dp)) {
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
