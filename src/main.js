import "./style.css";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

// Add or rename rooms here. Put each .glb file in public/models/.
const ROOMS = [
  {
    id: "living",
    name: "Living room",
    description: "A quiet place to begin.",
    model: "/models/living-room.glb",
    scale: 30,
    target: [0.293, 0.049, 0.012],
    cameraOffset: [0, 1.5, 14],
    plan: { x: 0, y: 0, w: 1, h: 1, icon: "sofa" }
  },
  {
    id: "bedroom",
    name: "Bedroom",
    description: "A softer place to land.",
    model: "/models/bedroom.glb",
    scale: 1,
    target: [-0.35, 1.5, -2.15],
    cameraOffset: [0, 1.5, 22],
    plan: { x: 1, y: 0, w: 1, h: 1, icon: "bed" }
  },
  {
    id: "cafe",
    name: "Cafe",
    description: "For making recipes and playing with furbabies.",
    model: "/models/cafe.glb",
    scale: 1,
    target: [-1.98, 1.5, -2.47],
    cameraOffset: [0, 1.5, 8],
    plan: { x: 0, y: 1, w: 1, h: 1, icon: "cup" }
  },
  {
    id: "studio",
    name: "Studio",
    description: "A corner for making things.",
    model: "/models/studio.glb",
    scale: 1,
    target: [0, 1, 0],
    cameraOffset: [0, 2.5, 7],
    plan: { x: 1, y: 1, w: 1, h: 1, icon: "spark" }
  }
];

const viewer = document.querySelector("#viewer");
const landingScreen = document.querySelector("#landingScreen");
const roomScreen = document.querySelector("#roomScreen");
const roomSwitcher = document.querySelector("#roomSwitcher");
const loading = document.querySelector("#viewerLoading");
const loadingText = document.querySelector("#loadingText");
const floorPlan = document.querySelector("#floorPlan");
const roomTitle = document.querySelector("#roomTitle");
const roomDescription = document.querySelector("#roomDescription");
const roomNumber = document.querySelector("#roomNumber");
const planCount = document.querySelector("#planCount");

planCount.textContent = `${String(ROOMS.length).padStart(2, "0")} SPACES`;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#d9d0c4");

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
camera.position.set(5, 3.5, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
viewer.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8c8278, 2.1));
const sunlight = new THREE.DirectionalLight(0xffe6c7, 2.2);
sunlight.position.set(5, 8, 4);
scene.add(sunlight);

const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.07;

// Allow limited camera movement
controls.enableRotate = true;
controls.enablePan = false;
controls.enableZoom = true;

// Zoom limits
controls.minDistance = 2;
controls.maxDistance = 12;

const loader = new GLTFLoader();
let currentModel = null;
let currentRoomIndex = 0;
let cameraMode = "inside";
let currentBounds = null;
let loadToken = 0;

function makeFloorPlan() {
  floorPlan.innerHTML = "";
  ROOMS.forEach((room, index) => {
    const button = document.createElement("button");
    button.className = "plan-room";
    button.type = "button";
    button.dataset.room = room.id;
    button.style.gridColumn = String(room.plan.x + 1);
    button.style.gridRow = String(room.plan.y + 1);
    button.innerHTML = `<span class="room-symbol">${symbolFor(room.plan.icon)}</span><span>${room.name}</span><small>${String(index + 1).padStart(2, "0")}</small>`;
    button.addEventListener("click", () => enterRoom(index));
    floorPlan.append(button);
  });
}

function makeRoomSwitcher() {
  roomSwitcher.innerHTML = "";
  ROOMS.forEach((room, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = room.name;
    button.addEventListener("click", () => loadRoom(index));
    roomSwitcher.append(button);
  });
}

function setSwitcherActive(index) {
  [...roomSwitcher.querySelectorAll("button")].forEach((button, i) => {
    button.classList.toggle("active", i === index);
  });
}

function enterRoom(index) {
  landingScreen.classList.add("hidden");
  roomScreen.classList.remove("hidden");
  requestAnimationFrame(() => {
    resize();
    loadRoom(index);
  });
}

function returnToPlan() {
  ++loadToken;
  roomScreen.classList.add("hidden");
  landingScreen.classList.remove("hidden");
}

function symbolFor(kind) {
  return ({
    sofa: "⌂",
    bed: "◒",
    book: "▤",
    cup: "☕",
    spark: "✳"
  })[kind] || "◇";
}

function setActiveRoom(index) {
  [...floorPlan.querySelectorAll(".plan-room")].forEach((button, i) => {
    const active = i === index;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function showLoading(message) {
  loadingText.textContent = message;
  loading.classList.remove("hidden");
}

function hideLoading() {
  loading.classList.add("hidden");
}

function fitCamera(bounds, targetPoint) {
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const room = ROOMS[currentRoomIndex];

  const target = new THREE.Vector3(...targetPoint);
  controls.target.copy(target);

  const offset = room.cameraOffset;

  camera.position.set(
    target.x + offset[0],
    target.y + offset[1],
    target.z + offset[2]
  );

  const maxDim = Math.max(size.x, size.y, size.z, 1);

  camera.fov = 50;
  camera.near = 0.01;
  camera.far = maxDim * 20;
  camera.updateProjectionMatrix();

  controls.minDistance = Math.max(maxDim * 0.3, 1);
  controls.maxDistance = Math.max(maxDim * 1.5, 3);

  // Restrict camera rotation
  const spherical = new THREE.Spherical().setFromVector3(
    camera.position.clone().sub(target)
  );

  controls.minAzimuthAngle = spherical.theta - 0.25;
  controls.maxAzimuthAngle = spherical.theta + 0.25;

  controls.minPolarAngle = Math.max(0.2, spherical.phi - 0.15);
  controls.maxPolarAngle = Math.min(Math.PI - 0.2, spherical.phi + 0.15);

  controls.update();
}

async function loadRoom(index) {
  const room = ROOMS[index];
  if (!room) return;
  const token = ++loadToken;
  currentRoomIndex = index;
  setActiveRoom(index);
  setSwitcherActive(index);
  roomTitle.textContent = room.name;
  roomDescription.textContent = room.description;
  roomNumber.textContent = `${String(index + 1).padStart(2, "0")} / ${String(ROOMS.length).padStart(2, "0")}`;
  showLoading(`Opening ${room.name.toLowerCase()}…`);

  loader.load(
    room.model,
    (gltf) => {
      if (token !== loadToken) {
        disposeObject(gltf.scene);
        return;
      }
      if (currentModel) {
        scene.remove(currentModel);
        disposeObject(currentModel);
      }
      currentModel = gltf.scene;
      if (room.scale && room.scale !== 1) {
        currentModel.scale.setScalar(room.scale);
      }
      scene.add(currentModel);
      currentBounds = new THREE.Box3().setFromObject(currentModel);
      fitCamera(currentBounds, room.target);
      hideLoading();
    },
    undefined,
    (error) => {
      if (token !== loadToken) return;
      console.error(`Could not load ${room.model}`, error);
      loadingText.textContent = `Add ${room.model.replace("/", "")} to the public/models folder to see this room.`;
      loading.classList.remove("hidden");
    }
  );
}

function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      materials.forEach((material) => {
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose();
      });
    }
  });
}

document.querySelectorAll(".camera-button").forEach((button) => {
  button.addEventListener("click", () => {
    cameraMode = button.dataset.camera;
    document.querySelectorAll(".camera-button").forEach((item) => {
      item.classList.toggle("active", item === button);
    });
    if (currentBounds) fitCamera(currentBounds, ROOMS[currentRoomIndex].target);
  });
});

document.querySelector("#homeButton").addEventListener("click", returnToPlan);

function resize() {
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(viewer);
resize();

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();

makeFloorPlan();
makeRoomSwitcher();
