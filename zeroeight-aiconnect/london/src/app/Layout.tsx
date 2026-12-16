// The one screen (t:208, t:232; spec §2.1, §2.3): the 56 px header; the left panel; the 40 px line above the map
// and the map; the drawer, closed on the first visit, sliding over the map from the right. Each region holds the
// component its build area owns; this file only places them and shares the drawer's width with what it covers.
import { lazy, Suspense, useEffect, useRef } from 'react';
import { useSession } from '../auth/useSession';
import { copy } from '../copy/en';
import { CompareHost } from '../features/boroughs/CompareHost';
import { AreaSwitch } from '../features/europe/AreaSwitch';
import { LandmarkDrawer } from '../features/landmark/LandmarkDrawer';
import { MethodologyHost } from '../features/methodology/MethodologyHost';
import { PhraseLine } from '../features/phrase/PhraseLine';
import { ShareHost } from '../features/share/ShareHost';
import { ErrorBanner } from '../features/states/ErrorBanner';
import { NoWebgl } from '../features/states/NoWebgl';
import { SignedOutCard } from '../features/states/SignedOutCard';
import { useElementWidth } from '../hooks/useElementWidth';
import { cx } from '../lib/cx';
import { px, setCssVar } from '../lib/cssVar';
import { useCanDrawMap } from '../map/useCanDrawMap';
import { useOpenLandmark } from '../state/useOpenLandmark';
import { useUrlDataChecks } from '../state/useUrlDataChecks';
import { useUrlState } from '../state/useUrlState';
import { useSeenByTitle } from './useSeenByTitle';
import { Header } from './Header/Header';
import { LeftPanel } from './LeftPanel';
import { LiveRegion } from './LiveRegion';
import styles from './Layout.module.css';

/** MapLibre and the map code load as their own chunk (t:937). */
const MapView = lazy(async () => ({ default: (await import('../map/MapView')).MapView }));

/** L-2h: the Europe view, its own chunk, loaded on the first `area=europe`. */
const EuropeView = lazy(async () => ({
  default: (await import('../features/europe/EuropeView')).EuropeView,
}));

export function Layout() {
  useSeenByTitle();
  const session = useSession();
  const openLandmark = useOpenLandmark();
  const [drawerRef, drawerWidth] = useElementWidth();
  const main = useRef<HTMLElement>(null);
  const mapDrawable = useCanDrawMap();
  const { area } = useUrlState();
  // L-2h §6: Europe is for everyone signed in; signed out there is nothing of ours to place on it.
  const europe = area === 'europe' && session === 'signedIn';
  // The `Questions from the UK | other countries` switch over the map's top-left corner (L-2h).
  const areaSwitch = session === 'signedIn';
  useUrlDataChecks();

  // What the drawer covers keeps clear of it: the line above the map, the banner, the centred messages and the map
  // controls read its measured width as --drawer-inset (0 when closed). The map's padding gets it as a prop.
  useEffect(() => {
    if (main.current !== null) setCssVar(main.current, '--drawer-inset', px(drawerWidth));
  }, [drawerWidth]);

  return (
    <div className={styles.app}>
      <div className={styles.header}>
        <Header />
      </div>

      <div className={styles.body}>
        <LeftPanel />

        <main ref={main} className={styles.main}>
          <div className={styles.phrase}>
            <PhraseLine />
          </div>

          <div className={styles.mapRegion}>
            {/* L-2h §7: under the Europe view the London map stays mounted but out of reach of Tab and readers. */}
            <div className={styles.mapLayer} inert={europe}>
              {mapDrawable && (
                <Suspense fallback={null}>
                  <MapView drawerWidth={drawerWidth} />
                </Suspense>
              )}
            </div>
            <div className={cx(styles.mapTop, areaSwitch && styles.underSwitch)}>
              <ErrorBanner />
            </div>
            {europe && (
              <Suspense
                fallback={
                  <p className={styles.europeLoading} role="status">
                    {copy.area.loading}
                  </p>
                }
              >
                <EuropeView />
              </Suspense>
            )}
            {areaSwitch && <AreaSwitch />}
            {(!mapDrawable || session !== 'signedIn') && (
              <div className={styles.mapCentre}>
                {!mapDrawable && <NoWebgl />}
                {session !== 'signedIn' && <SignedOutCard reason={session} />}
              </div>
            )}
          </div>

          {openLandmark !== undefined && (
            <aside ref={drawerRef} className={styles.drawer}>
              <LandmarkDrawer landmarkId={openLandmark} />
            </aside>
          )}
        </main>
      </div>

      <LiveRegion />
      <MethodologyHost />
      <CompareHost />
      <ShareHost />
    </div>
  );
}
