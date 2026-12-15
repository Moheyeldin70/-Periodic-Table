package com.periodictable.app.ui.components

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun LaunchIntroOverlay(
    title: String,
    subtitle: String,
    isDark: Boolean,
    onFinished: () -> Unit,
) {
    val emblemScale = remember { Animatable(0.55f) }
    val orbitRotation = remember { Animatable(0f) }
    val textAlpha = remember { Animatable(0f) }
    val textOffsetY = remember { Animatable(24f) }
    val containerAlpha = remember { Animatable(1f) }
    val containerScale = remember { Animatable(1f) }

    LaunchedEffect(Unit) {
        launch {
            emblemScale.animateTo(
                targetValue = 1f,
                animationSpec = spring(
                    dampingRatio = Spring.DampingRatioMediumBouncy,
                    stiffness = Spring.StiffnessMediumLow,
                ),
            )
        }
        launch {
            orbitRotation.animateTo(
                targetValue = 180f,
                animationSpec = tween(durationMillis = 1050, easing = FastOutSlowInEasing),
            )
        }
        launch {
            delay(140L)
            launch {
                textAlpha.animateTo(1f, tween(360, easing = FastOutSlowInEasing))
            }
            launch {
                textOffsetY.animateTo(0f, tween(420, easing = FastOutSlowInEasing))
            }
        }

        delay(880L)
        launch {
            containerAlpha.animateTo(0f, tween(280, easing = FastOutSlowInEasing))
        }
        containerScale.animateTo(1.06f, tween(280, easing = FastOutSlowInEasing))
        onFinished()
    }

    val primary = MaterialTheme.colorScheme.primary
    val secondary = MaterialTheme.colorScheme.secondary
    val bgTop = if (isDark) Color(0xFF070B12) else Color(0xFFF8FAFC)
    val bgCenter = if (isDark) Color(0xFF0C1A2E) else Color(0xFFE0F2FE)

    Box(
        modifier = Modifier
            .fillMaxSize()
            .graphicsLayer {
                alpha = containerAlpha.value
                scaleX = containerScale.value
                scaleY = containerScale.value
            }
            .background(
                Brush.radialGradient(
                    colors = listOf(bgCenter, bgTop),
                    radius = 950f,
                )
            )
            .clickable(
                indication = null,
                interactionSource = remember { MutableInteractionSource() },
                onClick = onFinished,
            ),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier = Modifier.padding(horizontal = 32.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(164.dp)
                    .graphicsLayer {
                        val s = emblemScale.value
                        scaleX = s
                        scaleY = s
                    },
                contentAlignment = Alignment.Center,
            ) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val w = size.width
                    val h = size.height
                    val cx = w / 2f
                    val cy = h / 2f
                    val rx = w * 0.42f
                    val ry = h * 0.16f

                    // Soft ambient halo
                    drawCircle(
                        brush = Brush.radialGradient(
                            colors = listOf(primary.copy(alpha = 0.24f), Color.Transparent),
                            center = Offset(cx, cy),
                            radius = w * 0.48f,
                        ),
                        radius = w * 0.48f,
                        center = Offset(cx, cy),
                    )

                    val tiltAngles = listOf(0f, 60f, 120f)
                    val rot = orbitRotation.value
                    tiltAngles.forEachIndexed { idx, baseTilt ->
                        val angle = baseTilt + rot * (if (idx % 2 == 0) 0.45f else -0.35f)
                        rotate(degrees = angle, pivot = Offset(cx, cy)) {
                            drawOval(
                                color = primary.copy(alpha = 0.55f - idx * 0.08f),
                                topLeft = Offset(cx - rx, cy - ry),
                                size = Size(rx * 2f, ry * 2f),
                                style = Stroke(width = 2.4.dp.toPx(), cap = StrokeCap.Round),
                            )

                            val theta = ((rot * 2.1 + idx * 120.0) * PI / 180.0)
                            val ex = cx + (rx * cos(theta)).toFloat()
                            val ey = cy + (ry * sin(theta)).toFloat()
                            drawCircle(
                                color = if (idx == 1) secondary else primary,
                                radius = 4.2.dp.toPx(),
                                center = Offset(ex, ey),
                            )
                        }
                    }

                    // Nucleus circle
                    drawCircle(
                        color = primary,
                        radius = 22.dp.toPx(),
                        center = Offset(cx, cy),
                    )
                }

                Surface(
                    color = Color.Transparent,
                ) {
                    Text(
                        text = "118",
                        fontSize = 14.sp,
                        fontFamily = FontFamily.Monospace,
                        fontWeight = FontWeight.ExtraBold,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                modifier = Modifier.graphicsLayer {
                    alpha = textAlpha.value
                    translationY = textOffsetY.value
                },
            ) {
                Text(
                    text = title,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.ExtraBold,
                    color = MaterialTheme.colorScheme.onBackground,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    text = subtitle,
                    fontSize = 13.sp,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            }
        }
    }
}
