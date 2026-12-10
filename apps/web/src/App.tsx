import { useStore } from './store';
import MobileShell from './components/MobileShell';
import TabBar from './components/TabBar';
import PinPeek from './components/PinPeek';
import ThemesScreen from './components/ThemesScreen';
import ChatScreen from './components/ChatScreen';
import ThemeDetailScreen from './components/ThemeDetailScreen';
import FullTreeScreen from './components/FullTreeScreen';
import MergeScreen from './components/MergeScreen';
import NotesScreen from './components/NotesScreen';
import SettingsScreen from './components/SettingsScreen';
import LabScreen from './components/LabScreen';

export default function App() {
  const { screen } = useStore();
  return (
    <MobileShell>
      {screen === 'themes' && <ThemesScreen />}
      {screen === 'chat' && <ChatScreen />}
      {screen === 'themeDetail' && <ThemeDetailScreen />}
      {screen === 'fullTree' && <FullTreeScreen />}
      {screen === 'merge' && <MergeScreen />}
      {screen === 'notes' && <NotesScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'lab' && <LabScreen />}
      <TabBar />
      <PinPeek />
    </MobileShell>
  );
}
