// Enterprise Console UI kit — reference composition of the canonical enterprise page skeletons.
// Registers the 23 kit icons the 412-glyph map lacks (side effect, evaluated once).
import './kit-icons';

export { EnterpriseConsole } from './EnterpriseConsole';
export type { EnterpriseConsoleProps } from './EnterpriseConsole';
export { Shell } from './Shell';
export type { ShellProps } from './Shell';
export { DataTableWorkspace, StatusLabel } from './DataTableWorkspace';
export type { DataTableWorkspaceProps, StatusLabelProps } from './DataTableWorkspace';
export { ListDetail } from './ListDetail';
export type { ListDetailProps } from './ListDetail';
export { DashboardScreen, Metric } from './DashboardScreen';
export type { MetricProps } from './DashboardScreen';
export { SettingsScreen } from './SettingsScreen';
export type { SettingsScreenProps } from './SettingsScreen';
export * from './data';
