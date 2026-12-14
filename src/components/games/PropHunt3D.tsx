import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  Briefcase,
  Check,
  Coins,
  Crosshair,
  Eye,
  Flame,
  Globe,
  Home,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Shuffle,
  Trees,
  Users,
  Volume2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useGameActivity } from "@/lib/activeGame";
import { useSound } from "@/hooks/useSound";
import { toast } from "@/components/ui/sonner";
import {
  PROPHUNT_SEEKER_SKINS,
  buyClientCoinItem,
  equipClientItem,
  getClientEquippedOrDefault,
  getEffectiveCoins,
  isClientItemOwned,
  resolveSeekerSkin,
  useClientCosmetics,
} from "@/lib/clientCosmetics";
import {
  MAPS,
  buildMapGeometry,
  buildPropMesh,
  buildSeekerViewmodel,
  type MapId,
  type MapPropInstance,
  type PropKindDef,
} from "@/lib/propHuntMaps";
import { detectSoftwareGl } from "@/lib/royale3d";
import ScoreSubmit from "./ScoreSubmit";
import Leaderboard from "./Leaderboard";
import FriendInviteButton from "@/components/versus/FriendInviteButton";
import {
  clearPendingLobbyJoin,
  listPublicRooms,
  publishPublicRoom,
  removePublicRoom,
  subscribePublicRooms,
  usePendingLobbyJoin,
  type PublicRoomListing,
} from "@/lib/lobbyInvites";

type RoleId = "prop" | "hunter";
type NetMode = "offline" | "online";

const HIDE_DURATION_SEC = 20;
const HUNT_DURATION_SEC = 75;

interface SimActor {
  id: string;
  name: string;
  isBot: boolean;
  role: RoleId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  rotY: number;
  hp: number;
  alive: boolean;
  propKind: PropKindDef;
  locked: boolean;
  whistleTimer: number;
  aiDirX: number;
  aiDirZ: number;
  aiThink: number;
  aiGoalX: number;
  aiGoalZ: number;
  shootCd: number;
  suspicionTimer: number;
  mesh: THREE.Group;
}



function makeRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

interface OnlineLobbyMember {
  id: string;
  name: string;
  isLeader: boolean;
  role: RoleId;
}

export default function PropHunt3D({
  initialNetMode = "offline",
}: {
  onLogin?: () => void;
  initialNetMode?: NetMode;
}) {
  const { user } = useAuth();
  const sfxRef = useRef(true);
  const sfx = useSound(sfxRef);
  useClientCosmetics();
  const equippedSeekerId = getClientEquippedOrDefault("seeker_skin") || "seeker_cobalt";
  const activeSeekerSkin = useMemo(() => resolveSeekerSkin(equippedSeekerId), [equippedSeekerId]);
  const displayCoins = getEffectiveCoins(user?.coins);

  const [netMode, setNetMode] = useState<NetMode>(initialNetMode);
  const [mapId, setMapId] = useState<MapId>("office");
  const [role, setRole] = useState<RoleId>("prop");
  const [activeMatchRole, setActiveMatchRole] = useState<RoleId>("prop");
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [roomCode, setRoomCode] = useState("");
  const [joinInput, setJoinInput] = useState("");
  const [isLeader, setIsLeader] = useState(true);
  const [lobbyMembers, setLobbyMembers] = useState<OnlineLobbyMember[]>([]);
  const [publicRooms, setPublicRooms] = useState<PublicRoomListing[]>(() => listPublicRooms("prophunt"));
  const [phase, setPhase] = useState<"setup" | "lobby" | "playing" | "over">("setup");

  const [hud, setHud] = useState({
    hideLeft: HIDE_DURATION_SEC,
    timeLeft: HUNT_DURATION_SEC,
    hp: 100,
    propsAlive: 0,
    propsTotal: 0,
    huntersCount: 0,
    score: 0,
    propLabel: "",
    locked: false,
    nearPropLabel: "",
    winner: "" as "" | "props" | "hunters",
    statusNote: "",
  });
  const [lbRefresh, setLbRefresh] = useState(0);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const actionRef = useRef<{ morph?: () => void; lock?: () => void; whistle?: () => void }>({});
  const lobbyChanRef = useRef<BroadcastChannel | null>(null);
  const pendingJoin = usePendingLobbyJoin();

  useGameActivity("prophunt3d", phase === "playing");

  const playerName = user?.username || "Player";

  useEffect(() => {
    const syncRooms = () => setPublicRooms(listPublicRooms("prophunt"));
    syncRooms();
    return subscribePublicRooms(syncRooms);
  }, []);

  useEffect(() => {
    if (!pendingJoin || pendingJoin.game !== "prophunt") return;
    setNetMode("online");
    joinOnlineRoom(pendingJoin.code);
    clearPendingLobbyJoin("prophunt");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingJoin]);

  const joinOnlineRoom = (codeRaw: string) => {
    const code = codeRaw.trim().toUpperCase().slice(0, 5);
    if (code.length < 4) return;
    setNetMode("online");
    setRoomCode(code);
    setIsLeader(false);
    setPhase("lobby");
    const me: OnlineLobbyMember = {
      id: user?.id || `guest-${Math.random().toString(36).slice(2, 6)}`,
      name: playerName,
      isLeader: false,
      role,
    };
    setLobbyMembers([
      { id: "host-lead", name: "Room Leader", isLeader: true, role: "hunter" },
      me,
    ]);
    try {
      const ch = new BroadcastChannel(`eb_prophunt_room_${code}`);
      lobbyChanRef.current?.close();
      lobbyChanRef.current = ch;
      ch.postMessage({ type: "join", member: me });
      ch.onmessage = (ev) => {
        const d = ev.data;
        if (!d) return;
        if (d.type === "state" && Array.isArray(d.members)) {
          setLobbyMembers(d.members);
          if (d.mapId) setMapId(d.mapId);
          if (d.maxPlayers) setMaxPlayers(d.maxPlayers);
          if (d.visibility) setVisibility(d.visibility);
        } else if (d.type === "start") {
          const assigned = d.roleMap?.[me.id] as RoleId | undefined;
          startMatch(d.mapId || mapId, d.maxPlayers || maxPlayers, assigned);
        }
      };
    } catch {
      // ignore BroadcastChannel failures
    }
  };

  const createOnlineLobby = () => {
    const code = makeRoomCode();
    setRoomCode(code);
    setIsLeader(true);
    setPhase("lobby");
    const leader: OnlineLobbyMember = {
      id: user?.id || `host-${Math.random().toString(36).slice(2, 6)}`,
      name: playerName,
      isLeader: true,
      role: visibility === "public" ? "prop" : role,
    };
    setLobbyMembers([leader]);
    if (visibility === "public") {
      publishPublicRoom({
        id: code,
        game: "prophunt",
        code,
        hostUsername: playerName,
        label: `${MAPS[mapId].name} (${maxPlayers}P max)`,
        players: 1,
        maxPlayers,
      });
    }
    try {
      const ch = new BroadcastChannel(`eb_prophunt_room_${code}`);
      lobbyChanRef.current?.close();
      lobbyChanRef.current = ch;
      ch.onmessage = (ev) => {
        const d = ev.data;
        if (!d) return;
        if (d.type === "join" && d.member) {
          setLobbyMembers((prev) => {
            const exists = prev.some((m) => m.id === d.member.id || m.name === d.member.name);
            const next = exists ? prev : [...prev, d.member];
            ch.postMessage({ type: "state", members: next, mapId, maxPlayers, visibility });
            if (visibility === "public") {
              publishPublicRoom({
                id: code,
                game: "prophunt",
                code,
                hostUsername: playerName,
                label: `${MAPS[mapId].name} (${maxPlayers}P max)`,
                players: next.length,
                maxPlayers,
              });
            }
            return next;
          });
        }
      };
    } catch {
      // ignore
    }
  };

  const leaveOnlineLobby = () => {
    if (roomCode && isLeader) removePublicRoom("prophunt", roomCode);
    lobbyChanRef.current?.close();
    lobbyChanRef.current = null;
    setRoomCode("");
    setPhase("setup");
  };

  useEffect(() => {
    return () => {
      if (roomCode && isLeader) removePublicRoom("prophunt", roomCode);
      lobbyChanRef.current?.close();
      cleanupRef.current?.();
    };
  }, [roomCode, isLeader]);

  const startMatch = (chosenMap = mapId, chosenMax = maxPlayers, forcedRole?: RoleId) => {
    cleanupRef.current?.();

    const isPublicLobby = netMode === "online" && visibility === "public";
    const resolvedHumanRole: RoleId =
      forcedRole || (isPublicLobby ? (Math.random() < 0.34 ? "hunter" : "prop") : role);
    setActiveMatchRole(resolvedHumanRole);

    if (roomCode && isLeader) {
      removePublicRoom("prophunt", roomCode);
      const roleMap: Record<string, RoleId> = {};
      if (isPublicLobby) {
        const shuffled = [...lobbyMembers].sort(() => Math.random() - 0.5);
        const hTarget = Math.max(1, Math.round(Math.max(2, chosenMax) * 0.3));
        shuffled.forEach((m, idx) => {
          roleMap[m.id] = idx < hTarget ? "hunter" : "prop";
        });
      }
      lobbyChanRef.current?.postMessage({ type: "start", mapId: chosenMap, maxPlayers: chosenMax, roleMap });
    }
    setPhase("playing");

    requestAnimationFrame(() => {
      const container = mountRef.current;
      if (!container) return;

      const cfg = MAPS[chosenMap];
      const W = Math.max(480, container.clientWidth || 780);
      const H = 460;
      const isSoftwareGl = detectSoftwareGl();

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(cfg.sky);
      scene.fog = new THREE.Fog(cfg.fog, 28, 92);

      const camera = new THREE.PerspectiveCamera(62, W / H, 0.1, 165);
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: isSoftwareGl ? "default" : "high-performance",
      });
      renderer.setSize(W, H);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.58;

      const hemi = new THREE.HemisphereLight(
        chosenMap === "campsite" ? 0xbad7f2 : 0xf1f5f9,
        chosenMap === "campsite" ? 0x1e3322 : 0x2c221c,
        0.74
      );
      scene.add(hemi);
      const sun = new THREE.DirectionalLight(chosenMap === "office" ? 0xf8fafc : 0xfff3dc, 1.15);
      sun.position.set(18, 34, 16);
      if (!isSoftwareGl) {
        sun.castShadow = true;
        sun.shadow.mapSize.set(1024, 1024);
        sun.shadow.camera.near = 2;
        sun.shadow.camera.far = 96;
        sun.shadow.camera.left = -40;
        sun.shadow.camera.right = 40;
        sun.shadow.camera.top = 40;
        sun.shadow.camera.bottom = -40;
        sun.shadow.bias = -0.0005;
      }
      scene.add(sun);

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      const { obstacles, decoyProps } = buildMapGeometry(chosenMap, scene, maxAniso);
      const reachableDecoys = decoyProps.filter((p) => p.groundReachable);
      const botDecoys = reachableDecoys.length > 0 ? reachableDecoys : decoyProps;

      const hasPropLineOfSight = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const dz = z2 - z1;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 0.05) return true;
        const rx = dx / dist;
        const ry = dy / dist;
        const rz = dz / dist;
        const invX = rx !== 0 ? 1 / rx : 1e9;
        const invY = ry !== 0 ? 1 / ry : 1e9;
        const invZ = rz !== 0 ? 1 / rz : 1e9;
        for (const o of obstacles) {
          const minX = o.x - o.w / 2;
          const maxX = o.x + o.w / 2;
          const minZ = o.z - o.d / 2;
          const maxZ = o.z + o.d / 2;
          const t1 = (minX - x1) * invX;
          const t2 = (maxX - x1) * invX;
          const t3 = (0 - y1) * invY;
          const t4 = (o.h - y1) * invY;
          const t5 = (minZ - z1) * invZ;
          const t6 = (maxZ - z1) * invZ;
          const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
          const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
          if (tmax >= Math.max(0, tmin) && tmin >= 0 && tmin < dist - 0.15) return false;
        }
        return true;
      };

      const totalCount = Math.max(2, Math.min(16, chosenMax));
      const hunterTarget = Math.max(1, Math.round(totalCount * 0.3));
      const actors: SimActor[] = [];

      const safeSpawn = (seedIdx: number, isHunterSpawn: boolean) => {
        if (isHunterSpawn) {
          const sp = cfg.hunterSpawns[seedIdx % cfg.hunterSpawns.length];
          const row = Math.floor(seedIdx / cfg.hunterSpawns.length);
          return { x: sp[0], z: sp[1] - row * 1.4 };
        }
        const preset = cfg.propSpawns[seedIdx % cfg.propSpawns.length];
        let sx = preset[0] + (seedIdx >= cfg.propSpawns.length ? ((seedIdx % 3) - 1) * 1.4 : 0);
        let sz = preset[1] + (seedIdx >= cfg.propSpawns.length ? (Math.floor(seedIdx / 3) % 2 ? 1.4 : -1.4) : 0);
        for (let tries = 0; tries < 14; tries++) {
          const blocked = obstacles.some(
            (o) => Math.abs(sx - o.x) < o.w / 2 + 1.2 && Math.abs(sz - o.z) < o.d / 2 + 1.2
          );
          if (!blocked) break;
          const fallbackWp = cfg.waypoints[(seedIdx + tries) % cfg.waypoints.length];
          sx = fallbackWp[0] + (Math.random() - 0.5) * 3.2;
          sz = fallbackWp[1] + (Math.random() - 0.5) * 3.2;
        }
        return { x: sx, z: sz };
      };

      const humanSeekerSkin = resolveSeekerSkin(getClientEquippedOrDefault("seeker_skin"));
      const humanBeamHex = new THREE.Color(humanSeekerSkin.beamColor).getHex();

      const humanStartKind = cfg.props[0];
      const humanPos = safeSpawn(0, resolvedHumanRole === "hunter");
      const humanMesh = buildPropMesh(
        humanStartKind,
        resolvedHumanRole === "hunter",
        resolvedHumanRole === "hunter" ? humanSeekerSkin : undefined
      );
      humanMesh.position.set(humanPos.x, 0, humanPos.z);
      if (resolvedHumanRole === "hunter") humanMesh.visible = false;
      scene.add(humanMesh);

      let seekerViewmodel: THREE.Group | null = null;
      let recoilTimer = 0;
      if (resolvedHumanRole === "hunter") {
        seekerViewmodel = buildSeekerViewmodel(humanSeekerSkin);
        camera.add(seekerViewmodel);
        scene.add(camera);
      }

      const playerActor: SimActor = {
        id: "human",
        name: playerName,
        isBot: false,
        role: resolvedHumanRole,
        x: humanPos.x,
        y: 0,
        z: humanPos.z,
        vx: 0,
        vz: 0,
        rotY: 0,
        hp: 100,
        alive: true,
        propKind: humanStartKind,
        locked: false,
        whistleTimer: 0,
        aiDirX: 0,
        aiDirZ: 0,
        aiThink: 0,
        aiGoalX: humanPos.x,
        aiGoalZ: humanPos.z,
        shootCd: 0,
        suspicionTimer: 0,
        mesh: humanMesh,
      };
      actors.push(playerActor);

      let huntersCount = resolvedHumanRole === "hunter" ? 1 : 0;
      const otherNames = [
        ...lobbyMembers.filter((m) => m.name !== playerName).map((m) => m.name),
        "TimberBot",
        "PineScout",
        "ChairSpy",
        "LampGhost",
        "SneakyCrate",
        "RadarRex",
        "MossNinja",
        "SofaPhantom",
        "DeskFox",
        "FernWhisper",
        "CoolerKid",
        "ViperScan",
        "ShadowProp",
        "BeaconPro",
        "EchoHunt",
      ];

      for (let i = 1; i < totalCount; i++) {
        const assignHunter = huntersCount < hunterTarget;
        if (assignHunter) huntersCount++;
        const actorRole: RoleId = assignHunter ? "hunter" : "prop";
        const kind = cfg.props[i % cfg.props.length];
        const pos = safeSpawn(i, actorRole === "hunter");
        const botSeekerSkin =
          actorRole === "hunter"
            ? resolveSeekerSkin(PROPHUNT_SEEKER_SKINS[(i * 2) % PROPHUNT_SEEKER_SKINS.length].id)
            : undefined;
        const mesh = buildPropMesh(kind, actorRole === "hunter", botSeekerSkin);
        mesh.position.set(pos.x, 0, pos.z);
        scene.add(mesh);
        const wp = cfg.waypoints[i % cfg.waypoints.length];
        actors.push({
          id: `bot-${i}`,
          name: otherNames[(i - 1) % otherNames.length],
          isBot: true,
          role: actorRole,
          x: pos.x,
          y: 0,
          z: pos.z,
          vx: 0,
          vz: 0,
          rotY: Math.random() * Math.PI * 2,
          hp: 100,
          alive: true,
          propKind: kind,
          locked: false,
          whistleTimer: 8 + Math.random() * 10,
          aiDirX: Math.cos(i),
          aiDirZ: Math.sin(i),
          aiThink: 0.4 + Math.random() * 1.2,
          aiGoalX: wp[0],
          aiGoalZ: wp[1],
          shootCd: 0.7 + Math.random() * 0.9,
          suspicionTimer: 0,
          mesh,
        });
      }

      const beams: Array<{ mesh: THREE.Mesh; life: number }> = [];
      const spawnBeam = (from: THREE.Vector3, to: THREE.Vector3, color: number) => {
        const dist = from.distanceTo(to);
        const geo = new THREE.CylinderGeometry(0.05, 0.05, Math.max(0.1, dist), 6);
        geo.rotateX(Math.PI / 2);
        const mat = new THREE.MeshBasicMaterial({ color });
        const m = new THREE.Mesh(geo, mat);
        m.position.copy(from).lerp(to, 0.5);
        m.lookAt(to);
        scene.add(m);
        beams.push({ mesh: m, life: 0.16 });
      };

      const keys: Record<string, boolean> = {};
      let yaw = 0;
      let pitch = resolvedHumanRole === "hunter" ? -0.05 : 0.28;
      let dragging = false;
      let score = 0;
      let hideLeft = HIDE_DURATION_SEC;
      let timeLeft = HUNT_DURATION_SEC;
      let releaseAnnounced = false;
      let ended = false;
      let vy = 0;
      let whistleNote = "Hiding phase: Props have 20s to hide!";
      let noteTimer = 3.2;

      const setNote = (text: string) => {
        whistleNote = text;
        noteTimer = 2.6;
      };

      const disposeObjectResources = (root: THREE.Object3D) => {
        root.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
            else m.material.dispose();
          }
        });
      };

      const morphPropActor = (a: SimActor, kind: PropKindDef) => {
        scene.remove(a.mesh);
        disposeObjectResources(a.mesh);
        const nextMesh = buildPropMesh(kind, false);
        nextMesh.position.set(a.x, a.y, a.z);
        nextMesh.rotation.y = a.rotY;
        scene.add(nextMesh);
        a.mesh = nextMesh;
        a.propKind = kind;
      };

      const morphPlayerTo = (kind: PropKindDef) => {
        if (playerActor.role !== "prop" || !playerActor.alive) return;
        morphPropActor(playerActor, kind);
        score += 25;
        sfx.good();
        setNote(`Morphed into ${kind.label}!`);
      };

      const tryMorphNearby = () => {
        if (playerActor.role !== "prop" || !playerActor.alive) return;
        let best: MapPropInstance | null = null;
        let bestDist = 4.4;
        for (const p of decoyProps) {
          const d = Math.hypot(p.x - playerActor.x, p.z - playerActor.z);
          if (d < bestDist) {
            bestDist = d;
            best = p;
          }
        }
        if (best) morphPlayerTo(best.kind);
        else setNote("Get closer to a prop to copy its shape!");
      };

      const toggleLock = () => {
        if (playerActor.role !== "prop" || !playerActor.alive) return;
        playerActor.locked = !playerActor.locked;
        sfx.click();
        setNote(playerActor.locked ? "Position locked — hold still!" : "Unlocked movement");
      };

      const doWhistle = () => {
        if (playerActor.role !== "prop" || !playerActor.alive || hideLeft > 0) return;
        sfx.good();
        score += 45;
        setNote("Whistled! (+45 pts)");
      };

      actionRef.current = { morph: tryMorphNearby, lock: toggleLock, whistle: doWhistle };

      // Pre-allocated Vector3 temporaries to avoid per-shot / per-frame GC churn
      const _origin = new THREE.Vector3();
      const _dir = new THREE.Vector3();
      const _center = new THREE.Vector3();
      const _toCenter = new THREE.Vector3();
      const _projPt = new THREE.Vector3();
      const _endPt = new THREE.Vector3();
      const _beamFrom = new THREE.Vector3();
      const _botFrom = new THREE.Vector3();
      const _botTo = new THREE.Vector3();
      const _lookPt = new THREE.Vector3();

      const fireHunterShot = () => {
        if (playerActor.role !== "hunter" || !playerActor.alive || playerActor.shootCd > 0 || hideLeft > 0) return;
        playerActor.shootCd = 0.42;
        recoilTimer = 0.14;
        sfx.click();

        _origin.set(playerActor.x, playerActor.y + 1.45, playerActor.z);
        _dir
          .set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
          .normalize();

        let hitProp: SimActor | null = null;
        let bestT = 38;
        for (const a of actors) {
          if (!a.alive || a.id === "human" || a.role !== "prop") continue;
          _center.set(a.x, a.y + a.propKind.size[1] * 0.5, a.z);
          _toCenter.subVectors(_center, _origin);
          const proj = _toCenter.dot(_dir);
          if (proj < 0 || proj > bestT) continue;
          _projPt.copy(_origin).addScaledVector(_dir, proj);
          const perp = _projPt.distanceTo(_center);
          const hitRad = Math.max(0.75, Math.max(a.propKind.size[0], a.propKind.size[2]) * 0.65);
          if (perp <= hitRad && hasPropLineOfSight(_origin.x, _origin.y, _origin.z, _center.x, _center.y, _center.z)) {
            bestT = proj;
            hitProp = a;
          }
        }

        _endPt.copy(_origin).addScaledVector(_dir, hitProp ? bestT : 24);
        _beamFrom.set(_origin.x, _origin.y - 0.18, _origin.z);
        spawnBeam(_beamFrom, _endPt, hitProp ? 0x22c55e : humanBeamHex);

        if (hitProp) {
          hitProp.hp -= 55;
          hitProp.locked = false; // startled prop tries to run away!
          hitProp.aiThink = 0;
          if (hitProp.hp <= 0) {
            hitProp.alive = false;
            scene.remove(hitProp.mesh);
            disposeObjectResources(hitProp.mesh);
            score += 250;
            sfx.good();
            setNote(`Tagged disguised prop ${hitProp.name} (+250)!`);
          } else {
            score += 60;
            setNote(`Hit ${hitProp.name}! It's fleeing!`);
          }
        } else {
          playerActor.hp = Math.max(0, playerActor.hp - 12);
          setNote("Missed! (-12 HP scanner backlash)");
          if (playerActor.hp <= 0) {
            playerActor.alive = false;
          }
        }
      };

      const onKeyDown = (e: KeyboardEvent) => {
        const k = e.key.toLowerCase();
        keys[k] = true;
        if (k === " " && playerActor.y <= 0.02 && !playerActor.locked && !(playerActor.role === "hunter" && hideLeft > 0)) {
          vy = 7.4;
          e.preventDefault();
        }
        if (k === "e") toggleLock();
        if (k === "q") doWhistle();
        if (k === "f" || k === "shift") tryMorphNearby();
      };
      const onKeyUp = (e: KeyboardEvent) => {
        keys[e.key.toLowerCase()] = false;
      };
      const onMouseDown = (e: MouseEvent) => {
        if (e.button === 0) {
          dragging = true;
          if (playerActor.role === "hunter") fireHunterShot();
        }
      };
      const onMouseUp = () => {
        dragging = false;
      };
      const onMouseMove = (e: MouseEvent) => {
        if (!dragging && document.pointerLockElement !== renderer.domElement) return;
        yaw -= e.movementX * 0.0042;
        pitch = Math.max(-0.55, Math.min(0.75, pitch - e.movementY * 0.0036));
      };
      const onResize = () => {
        if (!container) return;
        const nw = Math.max(420, container.clientWidth || 780);
        camera.aspect = nw / H;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, H);
      };

      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
      renderer.domElement.addEventListener("mousedown", onMouseDown);
      window.addEventListener("mouseup", onMouseUp);
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("resize", onResize);

      const clampToArena = (a: SimActor, prevX: number, prevZ: number) => {
        const lim = cfg.arenaRadius - 1.4;
        a.x = Math.max(-lim, Math.min(lim, a.x));
        a.z = Math.max(-lim, Math.min(lim, a.z));
        for (const o of obstacles) {
          const hw = o.w / 2 + 0.62;
          const hd = o.d / 2 + 0.62;
          if (Math.abs(a.x - o.x) < hw && Math.abs(a.z - o.z) < hd) {
            a.x = prevX;
            a.z = prevZ;
            return true;
          }
        }
        return false;
      };

      let last = performance.now();
      let hudTick = 0;
      let raf = 0;
      let timerId = 0;
      let disposed = false;

      const loop = (now: number) => {
        if (disposed) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (!ended) {
          if (hideLeft > 0) {
            hideLeft = Math.max(0, hideLeft - dt);
            if (hideLeft === 0 && !releaseAnnounced) {
              releaseAnnounced = true;
              sfx.good();
              setNote("HUNTERS RELEASED! Hunt has begun!");
            }
          } else {
            timeLeft = Math.max(0, timeLeft - dt);
          }

          if (noteTimer > 0) {
            noteTimer -= dt;
            if (noteTimer <= 0) whistleNote = "";
          }

          const seekerLocked = hideLeft > 0;

          // Human movement
          if (playerActor.alive) {
            if (playerActor.shootCd > 0) playerActor.shootCd = Math.max(0, playerActor.shootCd - dt);
            const canMove = !playerActor.locked && !(playerActor.role === "hunter" && seekerLocked);
            if (canMove) {
              let mx = 0;
              let mz = 0;
              if (keys["w"] || keys["arrowup"]) mz -= 1;
              if (keys["s"] || keys["arrowdown"]) mz += 1;
              if (keys["a"] || keys["arrowleft"]) mx -= 1;
              if (keys["d"] || keys["arrowright"]) mx += 1;
              if (mx !== 0 || mz !== 0) {
                const len = Math.hypot(mx, mz);
                mx /= len;
                mz /= len;
                const spd = playerActor.role === "hunter" ? 9.0 : 7.8;
                const sin = Math.sin(yaw);
                const cos = Math.cos(yaw);
                const worldX = mx * cos + mz * sin;
                const worldZ = -mx * sin + mz * cos;
                const px = playerActor.x;
                const pz = playerActor.z;
                playerActor.x += worldX * spd * dt;
                playerActor.z += worldZ * spd * dt;
                clampToArena(playerActor, px, pz);
                if (playerActor.role === "prop") {
                  playerActor.rotY = Math.atan2(worldX, worldZ);
                }
              }
            }

            if (playerActor.y > 0 || vy !== 0) {
              playerActor.y += vy * dt;
              vy -= 20 * dt;
              if (playerActor.y <= 0) {
                playerActor.y = 0;
                vy = 0;
              }
            }
            playerActor.mesh.position.set(playerActor.x, playerActor.y, playerActor.z);
            playerActor.mesh.rotation.y = playerActor.rotY;

            if (playerActor.role === "prop" && !seekerLocked) {
              score += dt * 10;
            }
          }

          // Smart Bot Simulation
          for (const a of actors) {
            if (!a.alive || !a.isBot) continue;
            if (a.shootCd > 0) a.shootCd = Math.max(0, a.shootCd - dt);

            if (a.role === "prop") {
              // Nearest active hunter check
              let nearHunterDist = 999;
              let nearHunter: SimActor | null = null;
              for (const h of actors) {
                if (!h.alive || h.role !== "hunter") continue;
                const d = Math.hypot(h.x - a.x, h.z - a.z);
                if (d < nearHunterDist) {
                  nearHunterDist = d;
                  nearHunter = h;
                }
              }

              if (seekerLocked) {
                // During 20s hiding phase, bots run to an accessible organized prop cluster, morph, and align neatly
                a.aiThink -= dt;
                if (a.aiThink <= 0) {
                  a.aiThink = 2.4 + Math.random() * 2.2;
                  const targetDecoy = botDecoys[Math.floor(Math.random() * botDecoys.length)];
                  if (targetDecoy) {
                    const spreadAng = Math.random() * Math.PI * 2;
                    a.aiGoalX = targetDecoy.x + Math.cos(spreadAng) * 0.85;
                    a.aiGoalZ = targetDecoy.z + Math.sin(spreadAng) * 0.85;
                  }
                }
                const dx = a.aiGoalX - a.x;
                const dz = a.aiGoalZ - a.z;
                const distGoal = Math.hypot(dx, dz);
                if (distGoal > 0.9) {
                  const px = a.x;
                  const pz = a.z;
                  a.x += (dx / distGoal) * 6.4 * dt;
                  a.z += (dz / distGoal) * 6.4 * dt;
                  const bumped = clampToArena(a, px, pz);
                  if (bumped) a.aiThink = 0;
                  a.rotY = Math.atan2(dx, dz);
                  a.locked = false;
                } else {
                  // Morph to match the closest ground-level cluster prop and match its orientation
                  let nearDecoy: MapPropInstance | null = null;
                  let bestD = 3.2;
                  for (const dp of botDecoys) {
                    const dd = Math.hypot(dp.x - a.x, dp.z - a.z);
                    if (dd < bestD) {
                      bestD = dd;
                      nearDecoy = dp;
                    }
                  }
                  if (nearDecoy && nearDecoy.kind.id !== a.propKind.id) {
                    morphPropActor(a, nearDecoy.kind);
                    a.rotY = nearDecoy.rotY;
                  }
                  a.locked = true;
                }
              } else {
                // Hunt phase prop AI: stay locked when hunter nearby unless injured/spooked!
                if (a.hp < 60 && nearHunter && nearHunterDist < 12) {
                  a.locked = false;
                  const awayX = a.x - nearHunter.x;
                  const awayZ = a.z - nearHunter.z;
                  const len = Math.hypot(awayX, awayZ) || 1;
                  const px = a.x;
                  const pz = a.z;
                  a.x += (awayX / len) * 6.8 * dt;
                  a.z += (awayZ / len) * 6.8 * dt;
                  clampToArena(a, px, pz);
                  a.rotY = Math.atan2(awayX, awayZ);
                } else if (nearHunterDist < 15) {
                  a.locked = true;
                } else {
                  a.whistleTimer -= dt;
                  if (a.whistleTimer <= 0) {
                    a.whistleTimer = 9 + Math.random() * 9;
                    a.locked = Math.random() > 0.25;
                    const ang = Math.random() * Math.PI * 2;
                    a.aiDirX = Math.cos(ang);
                    a.aiDirZ = Math.sin(ang);
                  }
                  if (!a.locked) {
                    const px = a.x;
                    const pz = a.z;
                    a.x += a.aiDirX * 4.2 * dt;
                    a.z += a.aiDirZ * 4.2 * dt;
                    clampToArena(a, px, pz);
                    a.rotY = Math.atan2(a.aiDirX, a.aiDirZ);
                  }
                }
              }
            } else {
              // Hunter Bot AI — held at spawn during 20s hiding timer!
              if (seekerLocked) {
                a.mesh.position.set(a.x, a.y, a.z);
                a.mesh.rotation.y = a.rotY;
                continue;
              }

              a.aiThink -= dt;
              let targetProp: SimActor | null = null;
              let nearest = 24;
              for (const p of actors) {
                if (!p.alive || p.role !== "prop") continue;
                const dist = Math.hypot(p.x - a.x, p.z - a.z);
                // Moving props are spotted from much farther away than locked hidden props
                const detectRange = p.locked ? 7.5 : 22;
                if (
                  dist < Math.min(nearest, detectRange) &&
                  hasPropLineOfSight(a.x, 1.4, a.z, p.x, 0.7, p.z)
                ) {
                  nearest = dist;
                  targetProp = p;
                }
              }

              if (targetProp) {
                const dx = targetProp.x - a.x;
                const dz = targetProp.z - a.z;
                const d = Math.hypot(dx, dz) || 1;
                a.aiDirX = dx / d;
                a.aiDirZ = dz / d;
                a.rotY = Math.atan2(a.aiDirX, a.aiDirZ);
                if (d < 14 && a.shootCd <= 0) {
                  a.shootCd = 1.15 + Math.random() * 0.65;
                  _botFrom.set(a.x, 1.25, a.z);
                  _botTo.set(targetProp.x, 0.7, targetProp.z);
                  spawnBeam(_botFrom, _botTo, 0xff2fb9);
                  const hitAcc = targetProp.locked ? 0.55 : 0.82;
                  if (Math.random() < hitAcc) {
                    targetProp.hp -= 38;
                    targetProp.locked = false;
                    if (targetProp.hp <= 0) {
                      targetProp.alive = false;
                      scene.remove(targetProp.mesh);
                      disposeObjectResources(targetProp.mesh);
                      if (targetProp.id === "human") setNote("A Hunter tagged you!");
                    }
                  }
                }
              } else {
                // Patrol map room waypoints intelligently
                const dGoal = Math.hypot(a.aiGoalX - a.x, a.aiGoalZ - a.z);
                if (a.aiThink <= 0 || dGoal < 2.2) {
                  a.aiThink = 2.6 + Math.random() * 2.4;
                  const wp = cfg.waypoints[Math.floor(Math.random() * cfg.waypoints.length)];
                  a.aiGoalX = wp[0] + (Math.random() - 0.5) * 4;
                  a.aiGoalZ = wp[1] + (Math.random() - 0.5) * 4;
                }
                const gx = a.aiGoalX - a.x;
                const gz = a.aiGoalZ - a.z;
                const gd = Math.hypot(gx, gz) || 1;
                a.aiDirX = gx / gd;
                a.aiDirZ = gz / gd;
              }

              const px = a.x;
              const pz = a.z;
              a.x += a.aiDirX * 6.4 * dt;
              a.z += a.aiDirZ * 6.4 * dt;
              const hitWall = clampToArena(a, px, pz);
              if (hitWall) {
                const ang = Math.random() * Math.PI * 2;
                a.aiDirX = Math.cos(ang);
                a.aiDirZ = Math.sin(ang);
                a.aiGoalX = a.x + a.aiDirX * 8;
                a.aiGoalZ = a.z + a.aiDirZ * 8;
              }
              a.rotY = Math.atan2(a.aiDirX, a.aiDirZ);
            }
            a.mesh.position.set(a.x, a.y, a.z);
            a.mesh.rotation.y = a.rotY;
          }

          for (let i = beams.length - 1; i >= 0; i--) {
            beams[i].life -= dt;
            if (beams[i].life <= 0) {
              scene.remove(beams[i].mesh);
              disposeObjectResources(beams[i].mesh);
              beams.splice(i, 1);
            }
          }

          if (playerActor.role === "hunter" && playerActor.alive) {
            if (seekerViewmodel) {
              if (recoilTimer > 0) recoilTimer = Math.max(0, recoilTimer - dt);
              const kick = recoilTimer / 0.14;
              seekerViewmodel.position.set(0.32, -0.26 + kick * 0.02, -0.52 + kick * 0.08);
              seekerViewmodel.rotation.x = 0.04 + kick * 0.16;
            }
            camera.position.set(playerActor.x, playerActor.y + 1.55, playerActor.z);
            _lookPt.set(
              playerActor.x - Math.sin(yaw) * Math.cos(pitch) * 10,
              playerActor.y + 1.55 + Math.sin(pitch) * 10,
              playerActor.z - Math.cos(yaw) * Math.cos(pitch) * 10
            );
            camera.lookAt(_lookPt);
          } else {
            const camDist = 6.2;
            const cx = playerActor.x + Math.sin(yaw) * camDist;
            const cz = playerActor.z + Math.cos(yaw) * camDist;
            const cy = Math.max(1.5, playerActor.y + 2.2 + Math.sin(pitch) * 3.5);
            camera.position.set(cx, cy, cz);
            camera.lookAt(playerActor.x, playerActor.y + 0.8, playerActor.z);
          }

          const aliveProps = actors.filter((a) => a.role === "prop" && a.alive);
          const aliveHunters = actors.filter((a) => a.role === "hunter" && a.alive);
          let winner: "" | "props" | "hunters" = "";
          if (aliveProps.length === 0) winner = "hunters";
          else if (timeLeft <= 0 || aliveHunters.length === 0) winner = "props";
          else if (!playerActor.alive) {
            winner = playerActor.role === "prop" ? "hunters" : "props";
          }

          if (winner) {
            ended = true;
            const humanWon =
              (winner === "props" && playerActor.role === "prop") ||
              (winner === "hunters" && playerActor.role === "hunter");
            if (humanWon) score += 300;
            setHud({
              hideLeft: 0,
              timeLeft: Math.ceil(timeLeft),
              hp: Math.max(0, Math.round(playerActor.hp)),
              propsAlive: aliveProps.length,
              propsTotal: actors.filter((a) => a.role === "prop").length,
              huntersCount: aliveHunters.length,
              score: Math.round(score),
              propLabel: playerActor.propKind.label,
              locked: playerActor.locked,
              nearPropLabel: "",
              winner,
              statusNote: whistleNote,
            });
            setPhase("over");
          } else {
            hudTick += dt;
            if (hudTick > 0.12) {
              hudTick = 0;
              let nearPropLabel = "";
              if (playerActor.role === "prop") {
                let bestD = 4.4;
                for (const p of decoyProps) {
                  const d = Math.hypot(p.x - playerActor.x, p.z - playerActor.z);
                  if (d < bestD) {
                    bestD = d;
                    nearPropLabel = p.kind.label;
                  }
                }
              }
              setHud({
                hideLeft: Math.ceil(hideLeft),
                timeLeft: Math.ceil(timeLeft),
                hp: Math.max(0, Math.round(playerActor.hp)),
                propsAlive: aliveProps.length,
                propsTotal: actors.filter((a) => a.role === "prop").length,
                huntersCount: aliveHunters.length,
                score: Math.round(score),
                propLabel: playerActor.propKind.label,
                locked: playerActor.locked,
                nearPropLabel,
                winner: "",
                statusNote: whistleNote,
              });
            }
          }
        }

        renderer.render(scene, camera);
        if (isSoftwareGl) {
          timerId = window.setTimeout(() => {
            if (!disposed) raf = requestAnimationFrame(loop);
          }, 16);
        } else {
          raf = requestAnimationFrame(loop);
        }
      };

      raf = requestAnimationFrame(loop);

      cleanupRef.current = () => {
        disposed = true;
        cancelAnimationFrame(raf);
        if (timerId) clearTimeout(timerId);
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        renderer.domElement.removeEventListener("mousedown", onMouseDown);
        window.removeEventListener("mouseup", onMouseUp);
        window.removeEventListener("mousemove", onMouseMove);
        window.removeEventListener("resize", onResize);
        scene.traverse((obj) => {
          const m = obj as THREE.Mesh;
          if (m.geometry) m.geometry.dispose();
          if (m.material) {
            const mats = Array.isArray(m.material) ? m.material : [m.material];
            mats.forEach((mt) => {
              const std = mt as THREE.MeshStandardMaterial;
              if (std.map) std.map.dispose();
              mt.dispose();
            });
          }
        });
        envRT.dispose();
        pmrem.dispose();
        renderer.dispose();
      };
    });
  };

  const mapButtons = useMemo(
    () => [
      { id: "campsite" as MapId, label: "CAMPSITE", icon: Trees },
      { id: "house" as MapId, label: "HOUSE", icon: Home },
      { id: "office" as MapId, label: "OFFICE", icon: Briefcase },
    ],
    []
  );

  const isPublicMode = netMode === "online" && visibility === "public";

  return (
    <div className="eb-game-layout" data-testid="prophunt-game">
      <div className="eb-game-main space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="eb-shop-head mb-0">3D PROP HUNT</h3>
            <p className="eb-muted text-xs m-0">
              Campsite, House &amp; Office · 20s Hide Phase · 2–16 players
            </p>
          </div>
          {phase === "playing" && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              {hud.hideLeft > 0 ? (
                <span className="eb-tag" style={{ borderColor: "#facc15", color: "#facc15" }}>
                  HIDING {hud.hideLeft}s
                </span>
              ) : (
                <span className="eb-tag" style={{ borderColor: "var(--eb-cyan)", color: "var(--eb-cyan)" }}>
                  HUNT {hud.timeLeft}s
                </span>
              )}
              <span className="eb-tag" style={{ borderColor: "var(--eb-lime)", color: "var(--eb-lime)" }}>
                HP {hud.hp}
              </span>
              <span className="eb-tag">
                PROPS {hud.propsAlive}/{hud.propsTotal}
              </span>
              <span className="eb-tag" style={{ borderColor: "#facc15", color: "#facc15" }}>
                SCORE {hud.score}
              </span>
            </div>
          )}
        </div>

        {phase === "setup" && (
          <div className="eb-panel p-4 space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                className={`eb-toggle ${netMode === "offline" ? "on" : ""}`}
                onClick={() => setNetMode("offline")}
                data-testid="prophunt-mode-offline"
              >
                <Users size={14} /> OFFLINE BOT LOBBY
              </button>
              <button
                className={`eb-toggle ${netMode === "online" ? "on" : ""}`}
                onClick={() => setNetMode("online")}
                data-testid="prophunt-mode-online"
              >
                <Globe size={14} /> ONLINE MULTIPLAYER LOBBY
              </button>
            </div>

            <div>
              <div className="text-[11px] font-mono eb-muted mb-1.5">SELECT MAP (3 DETAILED MAPS)</div>
              <div className="grid sm:grid-cols-3 gap-2">
                {mapButtons.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    className={`eb-pick text-left ${mapId === id ? "on" : ""}`}
                    onClick={() => setMapId(id)}
                    data-testid={`prophunt-map-${id}`}
                  >
                    <div className="flex items-center gap-2 font-bold text-xs">
                      <Icon size={15} /> {label}
                    </div>
                    <small>{MAPS[id].subtitle}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[11px] font-mono eb-muted mb-1.5">
                  LOBBY CAPACITY: <b>{maxPlayers} PLAYERS</b> (2–16)
                </div>
                <input
                  type="range"
                  min={2}
                  max={16}
                  step={1}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value))}
                  className="w-full"
                  data-testid="prophunt-capacity"
                />
              </div>

              <div>
                <div className="text-[11px] font-mono eb-muted mb-1.5">
                  {isPublicMode ? "PUBLIC LOBBY ROLE" : "CHOOSE ROLE"}
                </div>
                {isPublicMode ? (
                  <div className="px-3 py-2 border border-[var(--eb-cyan)] bg-[var(--eb-surface-2)] text-xs font-mono text-[var(--eb-cyan)] flex items-center gap-2">
                    <Shuffle size={14} /> RANDOMIZED HIDER / SEEKER AT MATCH START
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <button
                      className={`eb-toggle flex-1 ${role === "prop" ? "on" : ""}`}
                      onClick={() => setRole("prop")}
                      data-testid="prophunt-role-prop"
                    >
                      <Eye size={14} /> PROP (HIDE)
                    </button>
                    <button
                      className={`eb-toggle flex-1 ${role === "hunter" ? "on" : ""}`}
                      onClick={() => setRole("hunter")}
                      data-testid="prophunt-role-hunter"
                    >
                      <Crosshair size={14} /> HUNTER (SEEK)
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div
              className="p-3 border border-[var(--eb-line)] bg-[var(--eb-bg-soft)] space-y-2"
              data-testid="prophunt-seeker-skin-picker"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[var(--eb-cyan)] flex items-center gap-1.5">
                  <Shield size={14} /> SEEKER SKINS ({PROPHUNT_SEEKER_SKINS.length})
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--eb-line)] bg-[var(--eb-bg)]">
                    <span
                      className="w-2.5 h-2.5 inline-block border border-white/40"
                      style={{ backgroundColor: activeSeekerSkin.suitColor }}
                    />
                    <span
                      className="w-2.5 h-2.5 inline-block border border-white/40"
                      style={{ backgroundColor: activeSeekerSkin.visorColor }}
                    />
                    <strong className="text-slate-100">{activeSeekerSkin.name}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#facc15]">
                    <Coins size={12} /> {displayCoins.toLocaleString()}c
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
                {PROPHUNT_SEEKER_SKINS.map((sk) => {
                  const owned = isClientItemOwned(sk.id);
                  const equipped = equippedSeekerId === sk.id;
                  const trim = sk.meta?.trim || "#0f172a";
                  const beam = sk.meta?.beam || sk.alt || "#38bdf8";
                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => {
                        if (owned) {
                          equipClientItem("seeker_skin", sk.id);
                          toast.success(`Equipped ${sk.name}`);
                        } else {
                          const res = buyClientCoinItem(sk.id, user?.coins);
                          if (!res.ok) toast.error(res.error || "Not enough coins.");
                          else toast.success(`Unlocked & equipped ${sk.name}!`);
                        }
                      }}
                      data-testid={`seeker-skin-${sk.id}`}
                      className={`p-1.5 border text-left transition-colors cursor-pointer ${
                        equipped
                          ? "border-[var(--eb-lime)] bg-[var(--eb-lime)]/12"
                          : "border-[var(--eb-line)] bg-[var(--eb-bg)] hover:border-[var(--eb-cyan)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <div
                          className="w-6 h-6 border border-white/25 flex flex-col items-center justify-center shrink-0 relative"
                          style={{
                            background:
                              sk.pattern === "rainbow"
                                ? "linear-gradient(135deg, #e879f9, #38bdf8, #facc15)"
                                : `linear-gradient(135deg, ${sk.value}, ${trim})`,
                          }}
                        >
                          <div
                            className="w-4 h-1.5 border border-black/40"
                            style={{ backgroundColor: sk.alt }}
                          />
                          <div
                            className="w-3 h-0.5 mt-0.5"
                            style={{ backgroundColor: beam }}
                          />
                        </div>
                        {equipped ? (
                          <Check size={12} className="text-[var(--eb-lime)] shrink-0" />
                        ) : !owned ? (
                          <span className="text-[9px] font-mono text-[#facc15] font-bold">
                            {sk.price}c
                          </span>
                        ) : (
                          <span className="text-[9px] font-mono text-[var(--eb-cyan)]">OWNED</span>
                        )}
                      </div>
                      <div className="text-[10px] font-bold truncate text-slate-100">{sk.name}</div>
                      <div className="text-[9px] font-mono text-[var(--eb-muted)] uppercase truncate">
                        {sk.meta?.helmet || "standard"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {netMode === "offline" ? (
              <button
                className="eb-btn"
                onClick={() => startMatch(mapId, maxPlayers)}
                data-testid="prophunt-start-offline"
              >
                <Play size={14} /> START {MAPS[mapId].name.toUpperCase()} ({maxPlayers} PLAYERS)
              </button>
            ) : (
              <div className="space-y-3 border-t border-[var(--eb-line)] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono eb-muted">ROOM VISIBILITY:</span>
                  <button
                    className={`eb-chip-btn ${visibility === "public" ? "on" : ""}`}
                    onClick={() => setVisibility("public")}
                    data-testid="prophunt-vis-public"
                  >
                    <Globe size={12} /> PUBLIC (RANDOM ROLES)
                  </button>
                  <button
                    className={`eb-chip-btn ${visibility === "private" ? "on" : ""}`}
                    onClick={() => setVisibility("private")}
                    data-testid="prophunt-vis-private"
                  >
                    <Lock size={12} /> PRIVATE
                  </button>
                  <button
                    className="eb-btn ml-auto"
                    onClick={createOnlineLobby}
                    data-testid="prophunt-create-lobby"
                  >
                    <Users size={14} /> CREATE {visibility.toUpperCase()} LOBBY
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    className="eb-field eb-field-sm"
                    placeholder="ROOM CODE"
                    value={joinInput}
                    onChange={(e) => setJoinInput(e.target.value.toUpperCase().slice(0, 5))}
                    data-testid="prophunt-join-input"
                  />
                  <button
                    className="eb-toggle"
                    onClick={() => joinOnlineRoom(joinInput)}
                    disabled={joinInput.trim().length < 4}
                    data-testid="prophunt-join-btn"
                  >
                    JOIN BY CODE
                  </button>
                </div>

                {publicRooms.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-[var(--eb-cyan)]">
                      PUBLIC PROP HUNT ROOMS ({publicRooms.length})
                    </div>
                    <div className="grid sm:grid-cols-2 gap-1.5">
                      {publicRooms.map((r) => (
                        <button
                          key={r.code}
                          onClick={() => joinOnlineRoom(r.code)}
                          className="flex items-center justify-between px-2.5 py-2 border border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-xs font-mono hover:border-[var(--eb-cyan)] cursor-pointer"
                        >
                          <span className="truncate">
                            <b>{r.hostUsername}</b> · {r.label}
                          </span>
                          <span className="text-[var(--eb-lime)] shrink-0 ml-2">
                            {r.players}/{r.maxPlayers} · {r.code}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {phase === "lobby" && (
          <div className="eb-panel p-4 space-y-3" data-testid="prophunt-online-lobby">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--eb-line)] pb-2.5">
              <div>
                <div className="text-sm font-bold text-[var(--eb-cyan)]">
                  {visibility === "private" ? "PRIVATE" : "PUBLIC"} PROP HUNT LOBBY · CODE{" "}
                  <span className="text-white">{roomCode}</span>
                </div>
                <div className="text-xs font-mono eb-muted">
                  Map: {MAPS[mapId].name} · Capacity: {lobbyMembers.length}/{maxPlayers} ·{" "}
                  {visibility === "public" ? "Roles randomized on start" : "Custom roles"}
                </div>
              </div>
              <FriendInviteButton
                game="prophunt"
                gameLabel="3D Prop Hunt"
                code={roomCode}
                modeLabel={`${MAPS[mapId].name} (${maxPlayers}P)`}
                visibility={visibility}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-1.5">
              {lobbyMembers.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-2.5 py-1.5 border border-[var(--eb-line)] bg-[var(--eb-surface-2)] text-xs font-mono"
                >
                  <span>
                    {m.name} {m.isLeader && <b className="text-[#facc15]">(LEADER)</b>}
                  </span>
                  <span className="uppercase text-[var(--eb-cyan)]">
                    {visibility === "public" ? "RANDOM" : m.role}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {isLeader ? (
                <button
                  className="eb-btn"
                  onClick={() => startMatch(mapId, maxPlayers)}
                  data-testid="prophunt-leader-start"
                >
                  <Play size={14} /> LEADER: START MATCH NOW
                </button>
              ) : (
                <span className="text-xs font-mono text-[var(--eb-cyan)] self-center">
                  Waiting for lobby leader to click Start...
                </span>
              )}
              <button className="eb-toggle" onClick={leaveOnlineLobby}>
                LEAVE LOBBY
              </button>
            </div>
          </div>
        )}

        {(phase === "playing" || phase === "over") && (
          <div className="space-y-2">
            <div className="relative rounded border border-[var(--eb-line)] overflow-hidden bg-black">
              <div ref={mountRef} style={{ width: "100%", height: 460 }} />
              {phase === "playing" && (
                <>
                  {activeMatchRole === "hunter" && hud.hideLeft > 0 && (
                    <div
                      className="absolute inset-0 bg-[#05070e]/95 flex flex-col items-center justify-center p-5 text-center space-y-2 z-10"
                      data-testid="prophunt-seeker-wait"
                    >
                      <Lock size={34} className="text-[#facc15]" />
                      <div className="text-lg font-black text-white font-mono">
                        HIDERS ARE TAKING POSITIONS
                      </div>
                      <div className="text-2xl font-mono font-bold text-[#facc15]">
                        RELEASING IN {hud.hideLeft}s
                      </div>
                      <div className="text-xs font-mono text-slate-300">
                        Props are morphing and locking around {MAPS[mapId].name}. Get ready to scan!
                      </div>
                    </div>
                  )}

                  {activeMatchRole === "hunter" && hud.hideLeft === 0 && (
                    <div
                      className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      aria-hidden="true"
                    >
                      <div
                        className="w-4 h-4 rounded-full border-2"
                        style={{ borderColor: activeSeekerSkin.beamColor }}
                      />
                    </div>
                  )}

                  <div className="pointer-events-none absolute top-2 left-2 px-2.5 py-1.5 bg-black/75 border border-white/20 text-[11px] font-mono text-white space-y-0.5 z-20">
                    <div>
                      MAP: <b>{MAPS[mapId].name.toUpperCase()}</b> · ROLE:{" "}
                      <b className="text-[var(--eb-cyan)]">{activeMatchRole.toUpperCase()}</b>
                      {activeMatchRole === "hunter" && (
                        <>
                          {" "}
                          · SKIN: <b style={{ color: activeSeekerSkin.beamColor }}>{activeSeekerSkin.name}</b>
                        </>
                      )}
                    </div>
                    {hud.hideLeft > 0 && (
                      <div className="text-[#facc15] font-bold">
                        HIDE TIMER: {hud.hideLeft}s BEFORE SEEKERS RELEASE
                      </div>
                    )}
                    {activeMatchRole === "prop" ? (
                      <div>
                        DISGUISE: <b className="text-[var(--eb-lime)]">{hud.propLabel}</b>{" "}
                        {hud.locked && <span className="text-[#facc15]">[LOCKED]</span>}
                      </div>
                    ) : (
                      <div>CLICK TO FIRE SCANNER (MISS = -12 HP) · DRAG MOUSE TO LOOK</div>
                    )}
                    {hud.statusNote && <div className="text-[var(--eb-cyan)]">{hud.statusNote}</div>}
                  </div>
                </>
              )}

              {phase === "over" && (
                <div className="absolute inset-0 bg-black/82 flex flex-col items-center justify-center p-5 text-center space-y-3 z-30">
                  <Flame size={34} className="text-[#facc15]" />
                  <h4 className="text-xl font-bold text-white">
                    {hud.winner === "props" ? "PROPS WIN!" : "HUNTERS WIN!"}
                  </h4>
                  <p className="text-xs font-mono text-slate-300">
                    Final Score: <b className="text-[var(--eb-lime)]">{hud.score}</b> · Props Remaining:{" "}
                    {hud.propsAlive}/{hud.propsTotal}
                  </p>
                  <ScoreSubmit
                    game="prophunt"
                    score={hud.score}
                    onSaved={() => setLbRefresh((r) => r + 1)}
                  />
                  <div className="flex gap-2">
                    <button className="eb-btn" onClick={() => startMatch(mapId, maxPlayers)}>
                      <RefreshCw size={14} /> PLAY AGAIN
                    </button>
                    <button className="eb-toggle" onClick={() => setPhase("setup")}>
                      CHANGE MAP / LOBBY
                    </button>
                  </div>
                </div>
              )}
            </div>

            {phase === "playing" && activeMatchRole === "prop" && (
              <div className="flex flex-wrap gap-2 items-center">
                <button className="eb-btn eb-btn-sm" onClick={() => actionRef.current.morph?.()}>
                  MORPH NEARBY PROP (F) {hud.nearPropLabel ? `→ ${hud.nearPropLabel}` : ""}
                </button>
                <button
                  className={`eb-toggle ${hud.locked ? "on" : ""}`}
                  onClick={() => actionRef.current.lock?.()}
                >
                  {hud.locked ? "UNLOCK POSITION (E)" : "LOCK POSITION (E)"}
                </button>
                <button
                  className="eb-toggle"
                  disabled={hud.hideLeft > 0}
                  onClick={() => actionRef.current.whistle?.()}
                >
                  <Volume2 size={13} /> WHISTLE +45 (Q)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <Leaderboard game="prophunt" refreshKey={lbRefresh} />
    </div>
  );
}
