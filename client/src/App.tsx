import { useEffect, useState, useRef } from "react";
import { useNavigate, useLocation, Route, Routes } from "react-router";

import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "./redux/store";
import type { LibreRootState } from "./types/LibreRootState";
import type { ServerSetupType } from "./types/ServerConfigType";
import type { AuthStatus } from "./types/AuthType";
import { api } from "./utils/api";

// Redux Actions
import { fetchUserSettings } from "./redux/reducers/AppSettingsReducer";
import { clearSnack } from "./redux/reducers/SnackReducer";
import { setUser } from "./redux/reducers/AuthReducer";
import { hydrateDownloads } from "./redux/reducers/DownloadReducer";
import { closeLibreDialogs } from "@/redux/reducers/LibreDialogReducer";
import { setAuthStatus } from "./redux/reducers/AuthReducer";
import {
  SyncBookmarks,
  SyncReadingProgress,
} from "./redux/reducers/SyncReducer";

// UI
import {
  Dialog,
  DialogContent,
  IconButton,
  Snackbar,
  type SnackbarCloseReason,
  Alert,
} from "@mui/material";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import { XIcon } from "lucide-react";

// Components
import { HeaderBanner } from "./components/HeaderBanner/HeaderBanner";
import { Reader } from "./components/Reader/Reader";
import { Library } from "./components/Library/Library";
import { BottomControls } from "./components/BottomControls/BottomControls";
import { LoginScreen } from "./components/LoginScreen/LoginScreen";
import { SeriesBooks } from "./components/Library/SeriesCard/SeriesBooks";
import { BookCardMetaDataDialog } from "./components/Library/BookCardMetaDataDialog/BookCardMetaDataDialog";
import { DescriptionDialog } from "./components/Library/DescriptionDialog";
import { FixMismatchDialog } from "./components/Library/FixMismatchDialog";
import { SeriesManager } from "./components/SeriesManager/SeriesManager";
import { ServerManager } from "./components/ServerManager/ServerManager";
import { ProseReader } from "./components/ProseReader/ProseReader";

import { CollectionBooks } from "./components/Library/CollectionCard/CollectionBooks";
import { CollectionManager } from "./components/CollectionManager/CollectionManager";
import { useStandaloneMode } from "./utils/IsStandAlone";
import { UserManager } from "./components/UserManager/UserManager";
import { LibreStackInitialSetup } from "./components/Setup/LibreStackInitialSetup";
import { FixMisMatchComicVineDialog } from "./components/Library/FixMismatchComicVineDialog";
import { fetchLibraryData } from "./redux/reducers/LibraryReducer";

function useAuthBootstrap(): AuthStatus {
  const dispatch = useDispatch<AppDispatch>();
  const accessToken = useSelector((s: LibreRootState) => s.auth.accessToken);
  const hasToken = !!accessToken;
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const isOfflineError = (err: any) =>
    !err.response || [502, 503, 504].includes(err.response.status);

  const prevHasTokenRef = useRef(hasToken);
  const statusRef = useRef(authStatus);
  statusRef.current = authStatus;

  useEffect(() => {
    const wasLoggedIn = prevHasTokenRef.current;
    prevHasTokenRef.current = hasToken;

    if (!hasToken) {
      dispatch(setAuthStatus("unauthenticated"));
      return;
    }

    if (wasLoggedIn && statusRef.current === "authenticated") return;

    dispatch(setAuthStatus("checking"));

    api
      .get("/Auth/user")
      .then((res) => {
        dispatch(setUser(res.data));
        dispatch(setAuthStatus("authenticated"));
      })
      .catch((err) => {
        console.error(err);
        dispatch(
          setAuthStatus(isOfflineError(err) ? "offline" : "unauthenticated"),
        );
      });

    return () => {};
  }, [hasToken]);

  // Poll for the server coming back while offline
  // Checks every 5 seconds
  useEffect(() => {
    const id = setInterval(() => {
      api
        .get("/Auth/user")
        .then((res) => {
          dispatch(setUser(res.data));
          dispatch(setAuthStatus("authenticated"));
        })
        .catch((err) => {
          dispatch(
            setAuthStatus(isOfflineError(err) ? "offline" : "unauthenticated"),
          );
        });
    }, 5000);

    return () => {
      clearInterval(id);
    };
  }, [authStatus]);

  return authStatus;
}

function useSettingsSync(authStatus: AuthStatus) {
  const dispatch = useDispatch<AppDispatch>();
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (authStatus !== "authenticated" || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    dispatch(fetchUserSettings());
  }, [authStatus, dispatch]);
}

function App() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const isTouchDevice = /iPad|iPhone|iPod|Android/.test(navigator.userAgent);
  const isIosDevice = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const isStandAlone = useStandaloneMode();
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const snackData = useSelector((state: LibreRootState) => state.snack);
  const libreDialogs = useSelector(
    (state: LibreRootState) => state.libreDialogs,
  );
  const syncData = useSelector((state: LibreRootState) => state.sync);
  const libraryLength = useSelector(
    (state: LibreRootState) => state.library.books.length,
  );
  const theme = useTheme();
  const fullScreen = useMediaQuery(theme.breakpoints.down("md"));
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  const authStatus = useAuthBootstrap();
  useSettingsSync(authStatus);

  useEffect(() => {
    api
      .get("/Config/checkIfSetupComplete")
      .then((response) => {
        const { isSetupComplete, isBasePathSet }: ServerSetupType =
          response.data.value;
        if (!isSetupComplete || !isBasePathSet) {
          navigate("/setup");
        } else if (location.pathname === "/") {
          navigate(
            appSettings.showLibraryAsHome ? "/library" : "/serverManager",
          );
        }
      })
      .catch(() => {
        if (location.pathname === "/") {
          navigate("/library");
        }
      });
  }, []);

  // ******* Calls Reading Progress and bookmark syncing after coming back from offline mode
  useEffect(() => {
    setIsLoginOpen(authStatus === "unauthenticated");
    if (authStatus === "authenticated") {
      if (syncData?.readingProgress.length > 0) dispatch(SyncReadingProgress());
      if (syncData?.bookmarks.length > 0) dispatch(SyncBookmarks());
      if (libraryLength === 0 || !libraryLength)
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary || 1));
    }
  }, [authStatus]);

  useEffect(() => {
    if (authStatus === "authenticated" || authStatus === "offline")
      dispatch(hydrateDownloads());
  }, [authStatus, dispatch]);

  const handleCloseSnack = (
    _: React.SyntheticEvent | Event,
    reason?: SnackbarCloseReason,
  ) => {
    if (reason === "clickaway") {
      return;
    }

    dispatch(clearSnack());
  };

  const handleDialogClosing = () => {
    dispatch(closeLibreDialogs());
  };

  return (
    <div
      className={`primaryContainer ${isStandAlone && isIosDevice ? "standAloneBuffer" : ""}`}
    >
      <Routes>
        <Route path="/" element={<HeaderBanner />} />
        <Route
          path="/setup"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <LibreStackInitialSetup />
              {isTouchDevice && <BottomControls />}
            </div>
          }
        />
        <Route path="/reader/:id" element={<Reader />} />
        <Route path="/proseReader/:id" element={<ProseReader />} />
        <Route
          path="/library"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <Library />
            </div>
          }
        />
        <Route
          path="/serverManager"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <ServerManager />
            </div>
          }
        />
        <Route
          path="/seriesManager"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <SeriesManager />
            </div>
          }
        />
        <Route
          path="/userManager"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <UserManager />
            </div>
          }
        />
        <Route
          path="/series/:seriesId"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <SeriesBooks />
              <BottomControls />
            </div>
          }
        />
        <Route
          path="/collection/:collectionId"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <CollectionBooks />
              <BottomControls />
            </div>
          }
        />
        <Route
          path="/collectionManager"
          element={
            <div className="pageContent">
              <HeaderBanner />
              <CollectionManager />
            </div>
          }
        />
        <Route
          path="/login"
          element={
            <div>
              <HeaderBanner />
              {/* <LogIn /> */}
            </div>
          }
        />
      </Routes>

      <Dialog open={isLoginOpen} onClose={() => setIsLoginOpen(false)}>
        <DialogContent sx={{ position: "relative" }}>
          <IconButton
            onClick={() => setIsLoginOpen(false)}
            sx={{ position: "absolute", top: 8, right: 8 }}
          >
            <XIcon size={18} />
          </IconButton>
          <LoginScreen setIsLoginOpen={setIsLoginOpen} />
        </DialogContent>
      </Dialog>
      <Snackbar
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        open={snackData.isOpen}
        autoHideDuration={3000}
        onClose={handleCloseSnack}
      >
        <Alert
          onClose={handleCloseSnack}
          severity={snackData?.severity}
          variant="filled"
        >
          {snackData?.description}
        </Alert>
      </Snackbar>

      {libreDialogs.isBookDialogOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Dialog
            open={libreDialogs.isBookDialogOpen}
            onClose={handleDialogClosing}
            maxWidth="md"
            fullWidth={true}
            fullScreen={fullScreen}
            sx={{
              paddingTop: "calc(env(safe-area-inset-top))",
            }}
          >
            <BookCardMetaDataDialog
              bookId={libreDialogs.dialogBookId!}
              close={handleDialogClosing}
            />
          </Dialog>
        </div>
      )}

      {libreDialogs.isDescDialogOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Dialog
            open={libreDialogs.isDescDialogOpen}
            onClose={handleDialogClosing}
            maxWidth="lg"
            fullWidth={true}
          >
            <DescriptionDialog bookId={libreDialogs.dialogBookId} />
          </Dialog>
        </div>
      )}

      {libreDialogs.isFixMismatchDialogOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Dialog
            open={libreDialogs.isFixMismatchDialogOpen}
            onClose={handleDialogClosing}
            maxWidth="lg"
            fullWidth={true}
            fullScreen={fullScreen}
            sx={{ marginTop: "calc(env(safe-area-inset-top))" }}
          >
            <FixMismatchDialog bookId={libreDialogs.dialogBookId!} />
          </Dialog>
        </div>
      )}

      {libreDialogs.isComicVineFixMismatchDialogOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <Dialog
            open={libreDialogs.isComicVineFixMismatchDialogOpen}
            onClose={handleDialogClosing}
            maxWidth="lg"
            fullWidth={true}
            fullScreen={fullScreen}
            sx={{ marginTop: "calc(env(safe-area-inset-top))" }}
          >
            <FixMisMatchComicVineDialog bookId={libreDialogs.dialogBookId!} />
          </Dialog>
        </div>
      )}
    </div>
  );
}

export default App;
