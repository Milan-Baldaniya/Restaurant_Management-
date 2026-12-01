// Template registry: faithful React ports of the 8 production page templates of the Enterprise M3
// design system (source: templates/<slug>/<File>.dc.html). Name and description come from each
// source file's `<!-- @template name="..." description="..." -->` header; `props` mirrors its
// `data-props` block.

import { CONSOLE_SCREEN_PROPS, ConsoleScreen } from './console-screen';
import { DASHBOARD_PROPS, Dashboard } from './dashboard';
import { ERROR_PAGE_PROPS, ErrorPage } from './error-page';
import { FORM_PAGE_PROPS, FormPage } from './form-page';
import { LIST_PAGE_PROPS, ListPage } from './list-page';
import { RECORD_DETAIL_PROPS, RecordDetail } from './record-detail';
import { SETTINGS_PAGE_PROPS, SettingsPage } from './settings-page';
import { WIZARD_PROPS, Wizard } from './wizard';
import type { TemplateEntry } from './types';

export type { TemplateProp, TemplateEntry, TemplateSlug } from './types';

export const TEMPLATES: TemplateEntry[] = [
  {
    slug: 'console-screen',
    name: 'Enterprise console screen',
    description: 'M3 scaffold: top app bar, navigation rail, page header, toolbar and content region',
    Component: ConsoleScreen,
    props: CONSOLE_SCREEN_PROPS,
    source: 'templates/console-screen/ConsoleScreen.dc.html',
  },
  {
    slug: 'dashboard',
    name: 'Dashboard',
    description: 'KPI tiles, charts and a compact table — with a loading tweak that swaps in skeletons',
    Component: Dashboard,
    props: DASHBOARD_PROPS,
    source: 'templates/dashboard/Dashboard.dc.html',
  },
  {
    slug: 'error-page',
    name: 'Error page',
    description: 'Full-page operational state: not found, permission denied, offline or server error, with recovery actions',
    Component: ErrorPage,
    props: ERROR_PAGE_PROPS,
    source: 'templates/error-page/ErrorPage.dc.html',
  },
  {
    slug: 'form-page',
    name: 'Form page',
    description: 'Create/edit form: single 640px column, grouped sections, field-level validation, cancel/save footer',
    Component: FormPage,
    props: FORM_PAGE_PROPS,
    source: 'templates/form-page/FormPage.dc.html',
  },
  {
    slug: 'list-page',
    name: 'List page',
    description: 'Workspace list: navigation rail, page header, search and filters, M3 data table with selection, bulk actions and pagination',
    Component: ListPage,
    props: LIST_PAGE_PROPS,
    source: 'templates/list-page/ListPage.dc.html',
  },
  {
    slug: 'record-detail',
    name: 'Record detail',
    description: 'Record detail: back link, header with status and actions, section tabs, content cards and metadata side panel',
    Component: RecordDetail,
    props: RECORD_DETAIL_PROPS,
    source: 'templates/record-detail/RecordDetail.dc.html',
  },
  {
    slug: 'settings-page',
    name: 'Settings page',
    description: 'Settings: rail, section tabs, grouped toggle rows with supporting text',
    Component: SettingsPage,
    props: SETTINGS_PAGE_PROPS,
    source: 'templates/settings-page/SettingsPage.dc.html',
  },
  {
    slug: 'wizard',
    name: 'Wizard',
    description: 'Multi-step form: step indicator, one decision per step, review before commit',
    Component: Wizard,
    props: WIZARD_PROPS,
    source: 'templates/wizard/Wizard.dc.html',
  },
];

// Named exports for direct use.
export { ConsoleScreen, Dashboard, ErrorPage, FormPage, ListPage, RecordDetail, SettingsPage, Wizard };
export type { ConsoleScreenProps } from './console-screen';
export type { DashboardProps } from './dashboard';
export type { ErrorPageProps, ErrorPageKind } from './error-page';
export type { FormPageProps, FormPageFieldVariant } from './form-page';
export type { ListPageProps, ListPageDensity } from './list-page';
export type { RecordDetailProps, RecordDetailStatus } from './record-detail';
export type { SettingsPageProps, SettingsPageDensity } from './settings-page';
export type { WizardProps } from './wizard';
