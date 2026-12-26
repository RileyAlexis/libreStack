import React, { useState, useRef, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useMatch } from "react-router";
import { api } from "@/utils/api";
import type { LibreRootState } from "@/types/LibreRootState";
import type { AppDispatch } from "@/redux/store";
import type { LibraryListType } from "@/types/LibraryType";
import type { CoverSizes } from "@/types/LocalSettingsType";
import {
  getColumnGap,
  getDevice,
  CARDS_PER_ROW,
  SAFETY_PX,
} from "../Library/deviceSettings";

// Actions
import {
  setIsSyncing,
  setLastSelectedLibrary,
  setLayout,
  setShowCurrentlyReading,
  setShowToRead,
} from "@/redux/reducers/AppSettingsReducer";
import { fetchLibraryData } from "@/redux/reducers/LibraryReducer";
import { runSnack } from "@/redux/reducers/SnackReducer";
import { setCoverSize } from "@/redux/reducers/LocalSettingsReducer";

// UI
import {
  Menu,
  MenuItem,
  Divider,
  Switch,
  FormControlLabel,
  Dialog,
  Typography,
  Box,
  Button,
  IconButton,
  Tooltip,
  ButtonGroup,
} from "@mui/material";

import InstallMobileIcon from "@mui/icons-material/InstallMobile";

import {
  BoxesIcon,
  DeleteIcon,
  LandmarkIcon,
  LayoutDashboard,
  LibraryBig,
  PlusIcon,
  ScanSearch,
  ScanText,
  SearchIcon,
  SquareLibrary,
  UploadIcon,
  StepBackIcon,
} from "lucide-react";

// Components
import { NewLibraryDialog } from "../Library/NewLibraryDialog";
import { SearchControl } from "./SearchControl";
import { DeleteLibraryDialog } from "../Library/DeleteLibraryDialog";

import "./BottomControls.css";

type ActiveMenu = "library" | "manage" | "layout" | null;

export const BottomControls: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const [isCreateLibraryOpen, setIsCreateLibraryOpen] =
    useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const library = useSelector((state: LibreRootState) => state.library);
  const appSettings = useSelector((state: LibreRootState) => state.appSettings);
  const localSettings = useSelector(
    (state: LibreRootState) => state.localSettings,
  );
  const authStatus = useSelector(
    (state: LibreRootState) => state.auth.authStatus,
  );
  const libraryList = useSelector((state: LibreRootState) => state.libraryList);
  const hasSearchTerm = useSelector(
    (state: LibreRootState) => state.selections.librarySearchTerm.length > 0,
  );

  const libraryMatch = useMatch("/library");
  const isLibraryScreen = Boolean(libraryMatch);
  const [isSearching, setIsSearching] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const isSmall = window.innerWidth < 600;
  const [deferredPrompt, setDeferredPrompt] = useState<any | null>(null);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
    };
  }, []);

  const installApp = () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then((choiceResult: any) => {
        if (choiceResult.outcome === "accepted") {
          console.log("Accepted");
        } else {
          console.log("Rejected");
        }
        setDeferredPrompt(null);
      });
    }
  };

  const openMenu = (menu: ActiveMenu, e: React.MouseEvent<HTMLElement>) => {
    setIsSearching(false);
    setAnchorEl(e.currentTarget);
    setActiveMenu(menu);
  };

  const closeMenu = () => {
    setAnchorEl(null);
    setActiveMenu(null);
    setIsSearching(false);
  };

  const handleSelectLibrary = (libraryId: number) => {
    closeMenu();
    dispatch(setLastSelectedLibrary(libraryId));
  };

  const handleScanLibrary = () => {
    dispatch(setIsSyncing(true));
    api
      .post(`/LibraryScan/scanLibrary?libraryId=${library.id}`)
      .then(() => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "success",
            description: `${library.name} scanned.`,
          }),
        );
      })
      .catch((error) => {
        console.error(error.response.data.error);
        dispatch(
          runSnack({
            isOpen: true,
            severity: "warning",
            description: `Some Epubs could not be parsed`,
          }),
        );
      })
      .finally(() => {
        dispatch(setIsSyncing(false));
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      });
    closeMenu();
  };

  const handleMetadataRefresh = () => {
    dispatch(setIsSyncing(true));
    api
      .get(`metadata/refreshOpenLibraryData?libraryId=${library.id}`)
      .then(() => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "success",
            description: `${library.name} refreshed with Open Library data.`,
          }),
        );
        dispatch(setIsSyncing(false));
      })
      .catch((error) => {
        console.error(error);
        dispatch(
          runSnack({
            isOpen: true,
            severity: "error",
            description: `Error refreshing Open Library Data: ${error.response.data.error}`,
          }),
        );
        dispatch(setIsSyncing(false));
      });
    closeMenu();
  };

  const handleWikidataRefresh = () => {
    dispatch(setIsSyncing(true));
    api
      .get(`metadata/refreshWikidata?libraryId=${library.id}`)
      .then(() => {
        dispatch(
          runSnack({
            isOpen: true,
            severity: "success",
            description: `${library.name} refreshed with Wiki data.`,
          }),
        );
        dispatch(setIsSyncing(false));
      })
      .catch((error) => {
        console.error(error);
        dispatch(
          runSnack({
            isOpen: true,
            severity: "error",
            description: `Error refreshing Open Library Data: ${error.response.data.error}`,
          }),
        );
        dispatch(setIsSyncing(false));
      });
    closeMenu();
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    api
      .post("/Book/addBookEntry", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        params: { libraryId: library.id },
      })
      .then((_) => {})
      .catch((error) => console.error(error.response.data))
      .finally(() => {
        if (fileInputRef.current) fileInputRef.current.value = "";
        dispatch(fetchLibraryData(appSettings.lastSelectedLibrary));
      });
  };

  const handleDeleteUserLibrary = (item: LibraryListType) => {
    if (item) {
      dispatch(setLastSelectedLibrary(item.id));
      dispatch(fetchLibraryData(item.id));
      setIsDeleteOpen(true);
    }
  };

  const handleShowComplete = () => {
    dispatch(
      setLayout({
        ...appSettings.libraryLayout,
        showCompleted: !appSettings.libraryLayout.showCompleted,
      }),
    );
  };

  const handleChangeGroupBySeries = () => {
    dispatch(
      setLayout({
        ...appSettings.libraryLayout,
        groupBySeries: !appSettings.libraryLayout.groupBySeries,
      }),
    );
  };

  const handleChangeGroupByCollection = () => {
    dispatch(
      setLayout({
        ...appSettings.libraryLayout,
        groupByCollections: !appSettings.libraryLayout.groupByCollections,
      }),
    );
  };

  const handleShowOnlyDownloaded = () => {
    dispatch(
      setLayout({
        ...appSettings.libraryLayout,
        showOnlyDownloaded: !appSettings.libraryLayout.showOnlyDownloaded,
      }),
    );
  };

  const handleChangeShowCurrentlyReading = () => {
    dispatch(
      setShowCurrentlyReading(!appSettings.libraryLayout.showCurrentlyReading),
    );
  };

  const handleChangeShowToRead = () => {
    dispatch(setShowToRead(!appSettings.libraryLayout.showToRead));
  };

  // const handleSetShowSharedBooks = () => {
  //   dispatch(
  //     setLayout({
  //       ...appSettings.libraryLayout,
  //       showSharedBooks: !appSettings.libraryLayout.showSharedBooks,
  //     }),
  //   );
  // };

  const handleSetCoverSize = (value: CoverSizes) => {
    const el = document.querySelector(
      ".bookCardContainer",
    ) as HTMLElement | null;
    const parent = el?.parentElement;
    if (!el || !parent) return;

    const es = getComputedStyle(el);
    const ps = getComputedStyle(parent);

    const margins =
      (parseFloat(es.marginLeft) || 0) + (parseFloat(es.marginRight) || 0);
    const gap =
      getColumnGap(value) *
      parseFloat(getComputedStyle(document.documentElement).fontSize);
    const parentPadding =
      (parseFloat(ps.paddingLeft) || 0) + (parseFloat(ps.paddingRight) || 0);

    const overhead =
      el.getBoundingClientRect().width -
      localSettings.libraryCoverSize.width +
      margins;

    const n = CARDS_PER_ROW[getDevice()][value];
    const usable = parent.clientWidth - parentPadding - gap * (n - 1);
    const width =
      Math.floor(usable / n - overhead) - SAFETY_PX[getDevice()][value];

    dispatch(
      setCoverSize({
        width: width,
        selected: value,
      }),
    );
  };

  const menubarButtonSx = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 0.25,
    minWidth: 0,
    flex: 1,
    py: 0.75,
    color: "text.primary",
    "& .MuiButton-startIcon": { margin: 0 },
  };

  return (
    <div className="bottomControlsContainer">
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleUpload}
        style={{ display: "none" }}
      />

      <Box className="bottomMenuBar" sx={{ display: "flex" }}>
        {isLibraryScreen && (
          <Button
            sx={menubarButtonSx}
            startIcon={<LandmarkIcon />}
            onClick={(e) => {
              openMenu("library", e);
              navigate("/library");
            }}
          >
            <Typography variant="caption">Library</Typography>
          </Button>
        )}
        {!isLibraryScreen && (
          <Button
            sx={menubarButtonSx}
            startIcon={<StepBackIcon />}
            onClick={() => {
              navigate("/library");
            }}
          >
            <Typography variant="caption">Back</Typography>
          </Button>
        )}
        <Button
          sx={menubarButtonSx}
          startIcon={<LibraryBig />}
          onClick={(e) => {
            openMenu("manage", e);
          }}
        >
          <Typography variant="caption">Manage</Typography>
        </Button>
        <Button
          sx={menubarButtonSx}
          startIcon={<LayoutDashboard />}
          onClick={(e) => openMenu("layout", e)}
        >
          <Typography variant="caption">Layout</Typography>
        </Button>
        <Button
          sx={[
            menubarButtonSx,
            { background: hasSearchTerm ? "lightgreen" : undefined },
          ]}
          startIcon={<SearchIcon />}
          onClick={() => setIsSearching(!isSearching)}
        >
          <Typography variant="caption">Search</Typography>
        </Button>
        {deferredPrompt && !isIOS && (
          <Button
            sx={menubarButtonSx}
            startIcon={<InstallMobileIcon />}
            onClick={() => installApp()}
          >
            <Typography variant="caption">Install App</Typography>
          </Button>
        )}
      </Box>

      {/* Library menu */}
      <Menu
        anchorEl={anchorEl}
        open={activeMenu === "library"}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        transformOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {libraryList.map((item) => (
          <MenuItem
            key={item.id}
            selected={item.id === appSettings.lastSelectedLibrary}
            onClick={() => handleSelectLibrary(item.id)}
            sx={{ justifyContent: "space-between" }}
            disabled={authStatus !== "authenticated"}
          >
            {item.name}
            {item.isUserLibrary && (
              <Tooltip title="Delete Library">
                <IconButton
                  onClick={() => handleDeleteUserLibrary(item)}
                  disabled={authStatus !== "authenticated"}
                >
                  <DeleteIcon color="red" />
                </IconButton>
              </Tooltip>
            )}
          </MenuItem>
        ))}
        <Divider />
        <MenuItem
          onClick={() => {
            setIsCreateLibraryOpen(true);
            closeMenu();
          }}
          disabled={authStatus !== "authenticated"}
        >
          <PlusIcon size={18} style={{ marginRight: 8 }} />
          Create New Library
        </MenuItem>
        <MenuItem
          onClick={handleScanLibrary}
          disabled={authStatus !== "authenticated"}
        >
          <ScanSearch size={18} style={{ marginRight: 8 }} />
          Scan Library
        </MenuItem>
      </Menu>

      {/* Manage menu */}
      <Menu
        anchorEl={anchorEl}
        open={activeMenu === "manage"}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        transformOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <MenuItem
          onClick={(e) => {
            e.stopPropagation();
            navigate("/seriesManager");
          }}
          disabled={authStatus !== "authenticated"}
        >
          <SquareLibrary size={18} style={{ marginRight: 8 }} />
          Series Manager
        </MenuItem>
        <MenuItem
          onClick={(e) => {
            e.stopPropagation();
            navigate("/collectionManager");
          }}
          disabled={authStatus !== "authenticated"}
        >
          <BoxesIcon size={18} style={{ marginRight: 8 }} />
          Collections Manager
        </MenuItem>
        <MenuItem
          onClick={handleMetadataRefresh}
          disabled={appSettings.isSyncing || authStatus !== "authenticated"}
        >
          <ScanText size={18} style={{ marginRight: 8 }} />
          Refresh Open Library Metadata
        </MenuItem>
        <MenuItem
          onClick={handleWikidataRefresh}
          disabled={appSettings.isSyncing || authStatus !== "authenticated"}
        >
          <ScanText size={18} style={{ marginRight: 8 }} />
          Refresh Wikidata Metadata
        </MenuItem>
        <MenuItem
          onClick={() => {
            fileInputRef.current?.click();
            closeMenu();
          }}
          disabled={authStatus !== "authenticated"}
        >
          <UploadIcon size={18} style={{ marginRight: 8 }} />
          Upload Book
        </MenuItem>
      </Menu>

      {/* Layout menu */}
      <Menu
        anchorEl={anchorEl}
        open={activeMenu === "layout"}
        onClose={closeMenu}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
        transformOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.showCompleted}
                onChange={handleShowComplete}
              />
            }
            label="Show Read"
          />
        </MenuItem>
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.groupBySeries}
                onChange={handleChangeGroupBySeries}
              />
            }
            label="Group By Series"
          />
        </MenuItem>
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.groupByCollections}
                onChange={handleChangeGroupByCollection}
              />
            }
            label="Group By Collection"
          />
        </MenuItem>
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.showCurrentlyReading}
                onChange={handleChangeShowCurrentlyReading}
              />
            }
            label="Show Currrently Reading"
          />
        </MenuItem>
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.showToRead}
                onChange={handleChangeShowToRead}
              />
            }
            label="Show To Read"
          />
        </MenuItem>
        <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.showOnlyDownloaded}
                onChange={handleShowOnlyDownloaded}
              />
            }
            label="Show Only Downloaded"
          />
        </MenuItem>
        {/* <MenuItem className="menubarSwitch" disableRipple>
          <FormControlLabel
            control={
              <Switch
                checked={appSettings.libraryLayout.showSharedBooks}
                onChange={handleSetShowSharedBooks}
              />
            }
            label="Show Shared Books"
          />
        </MenuItem> */}

        <Divider />
        <Box className="menubarSubContent" sx={{ px: 2, py: 1 }}>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ marginBottom: "0.25em" }}
          >
            Cover Size
          </Typography>
          {!isSmall && (
            <ButtonGroup variant="outlined" size="large">
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "xs"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("xs")}
              >
                Xs
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "s"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("s")}
              >
                Sm
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "m"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("m")}
              >
                Md
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "lg"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("lg")}
              >
                Lg
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "xl"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("xl")}
              >
                Xl
              </Button>
            </ButtonGroup>
          )}
          {isSmall && (
            <ButtonGroup variant="outlined" size="large">
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "s"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("s")}
              >
                Sm
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "m"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("m")}
              >
                Md
              </Button>
              <Button
                variant={
                  localSettings.libraryCoverSize.selected === "lg"
                    ? "contained"
                    : "outlined"
                }
                onClick={() => handleSetCoverSize("lg")}
              >
                Lg
              </Button>
            </ButtonGroup>
          )}
        </Box>
      </Menu>
      {isSearching && <SearchControl />}

      <Dialog open={isCreateLibraryOpen} onClose={setIsCreateLibraryOpen}>
        <NewLibraryDialog setIsCreateLibraryOpen={setIsCreateLibraryOpen} />
      </Dialog>

      <Dialog open={isDeleteOpen} onClose={setIsDeleteOpen}>
        <DeleteLibraryDialog setIsDeleteOpen={setIsDeleteOpen} />
      </Dialog>
    </div>
  );
};
