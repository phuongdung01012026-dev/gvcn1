
import { GoogleScriptProvider } from '../providers/googleScriptProvider';
import { DataProvider } from './dataProvider';

// Switch to Real Backend
export const provider: DataProvider = new GoogleScriptProvider();
