<script setup lang="ts">
import { useId } from 'vue';

import { useI18n } from '@/composables/useI18n';

/**
 * «Ajustes» del inicio en el celular (#139, ADR 0041): el idioma y el tema,
 * que en el mapa ya no tienen cabecera donde ir. Van al final de la
 * bienvenida del panel, con los créditos, como una sección con su título:
 * se encuentran al subir el panel y con el lector, por el título. En las
 * demás páginas siguen en la cabecera. Baja aparte, con los enlaces del
 * layout (components/links.ts); los dos controles los pone el inicio en el
 * slot, con los que le da el layout (navigation/tabs.ts).
 */
const { t } = useI18n();
const headingId = useId();
</script>

<template>
    <section class="settings" :aria-labelledby="headingId" data-settings>
        <h2 :id="headingId" class="settings-title" data-settings-title>{{ t('settings.title') }}</h2>
        <div class="settings-row" data-settings-row>
            <slot />
        </div>
    </section>
</template>

<style scoped>
.settings {
    margin-top: 0.5rem;
    padding-top: 0.5rem;
    border-top: 1px solid var(--color-line);
}

.settings-title {
    font-size: 1rem;
    line-height: 1.5rem;
}

.settings-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    margin-top: 0.5rem;
}
</style>

<!--
    La bienvenida compacta del panel al costado (`side:`, app.css): una tarjeta
    baja que deja ver el mapa. Todo va bajo `[data-sheet]`, que solo lleva el
    panel flotante: el panel de abajo del celular, la barra lateral y el panel
    sin mapa quedan como están. Aquí y no en el inicio ni en app.css: viaja con
    los ajustes y no con el arranque. Sin `scoped`, porque son elementos del
    inicio. La presentación y el título «Ajustes» quedan para el lector.
-->
<style>
@media (width >= 48rem), (width >= 30rem) and (height < 32rem) {
    [data-sheet] > [data-sheet-body]:has(> [data-sidebar-footer]) {
        padding-bottom: 0.5rem;
    }

    [data-sheet] > [data-sheet-body]:has([data-search-open], [data-welcome-skeleton]) > [data-welcome-heading] {
        font-size: 1.125rem;
        line-height: 1.75rem;
    }

    [data-sheet] > [data-sheet-body]:has([data-search-open], [data-welcome-skeleton]) > [data-welcome-intro],
    [data-sheet] [data-sidebar-footer] > [data-settings] > [data-settings-title] {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }

    /* Cuántos hay, en una línea corta bajo el título, sin la raya que los separaba. */
    [data-sheet] > [data-sheet-body]:has([data-search-open], [data-welcome-skeleton]) > [data-welcome-count] {
        margin-top: 0;
        padding-top: 0;
        border-top-width: 0;
    }

    [data-sheet] > [data-sheet-body]:has([data-search-open]) > [data-welcome-count] > [data-welcome-total] {
        color: var(--color-ink-muted);
    }

    /* «Sugerime algo» y «Almuerzos de hoy» en una fila; si no entran, envuelven. */
    [data-sheet] > [data-sheet-body]:has([data-search-open]) [data-suggest],
    [data-sheet] > [data-sheet-body]:has([data-search-open]) [data-lunches] {
        flex: 1 0 auto;
        justify-content: center;
        gap: 0.375rem;
        padding-inline: 0.75rem;
    }

    /* Vacía no ocupa una fila, y sigue en la página para anunciar. */
    [data-sheet] [data-welcome-status]:empty {
        position: absolute;
    }

    /* El pie: los créditos y los documentos en una fila (su texto puede ir en dos renglones) y debajo los ajustes. */
    [data-sheet] [data-sidebar-footer] {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        column-gap: 0.75rem;
        margin-top: 0.5rem;
        border-top: 1px solid var(--color-line);
    }

    [data-sheet] [data-sidebar-footer] > [data-credits] {
        flex: 1 1 0%;
        align-self: center;
        margin-top: 0;
        font-size: 0.75rem;
        line-height: 1rem;
    }

    [data-sheet] [data-sidebar-footer] > [data-legal-links] {
        flex: 2 1 0%;
        font-size: 0.75rem;
        line-height: 1rem;
    }

    [data-sheet] [data-sidebar-footer] > [data-legal-links] > [data-legal-list] {
        flex-wrap: nowrap;
        justify-content: space-between;
        column-gap: 0.75rem;
    }

    [data-sheet] [data-sidebar-footer] > [data-settings] {
        position: relative;
        flex-basis: 100%;
        margin-top: 0;
        padding-top: 0;
        border-top-width: 0;
    }

    [data-sheet] [data-sidebar-footer] > [data-settings] > [data-settings-row] {
        margin-top: 0;
    }
}
</style>
