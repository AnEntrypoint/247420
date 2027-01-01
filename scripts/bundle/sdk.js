import { createElement, applyDiff } from 'design/vendor/webjsx/index.js';
import { AppShell, Topbar, Crumb, Side, Chip, Heading, Lede, Icon } from 'design/src/components/shell.js';
import { Panel, Install, Receipt } from 'design/src/components/content.js';
import { initTheme } from 'design/src/theme.js';

window.ds = {
    h: createElement,
    applyDiff,
    initTheme,
    components: { AppShell, Topbar, Crumb, Side, Chip, Heading, Lede, Icon, Panel, Install, Receipt },
};
initTheme();
