/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { PlanetaryViewport } from './components/PlanetaryViewport';

export const App: React.FC = () => {
  return (
    <main className="w-screen h-screen overflow-hidden bg-[#04060b]">
      <PlanetaryViewport />
    </main>
  );
};

export default App;
