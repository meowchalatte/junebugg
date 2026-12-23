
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
    position: [-6.8, 5.2, -6.2],
    target: [0.3, 0.7, 0.3],
    fov: 40,
    minDistance: 7,
    maxDistance: 14,
    azimuth: [-165, -100],
    polar: [45, 75],
    plan: { x: 0, y: 0, w: 1, h: 1, icon: "sofa" }
  },
  {
    id: "bedroom",
    name: "Bedroom",
    description: "A softer place to land.",
    model: "/models/bedroom.glb",
    position: [3.8, 1.7, -2.55],
    target: [1.0, 0.7, -2.55],
    fov: 60,
    minDistance: 2,
    maxDistance: 3.2,
    azimuth: [82, 98],
    polar: [60, 80],
    plan: { x: 1, y: 0, w: 1, h: 1, icon: "bed" }
  },
  {
    id: "cafe",
    name: "Cafe",
    description: "For making recipes and playing with furbabies.",
    model: "/models/cafe.glb",
    position: [0.2, 1.8, 1.95],
    target: [-0.1, 1.0, -0.9],
    fov: 65,
    minDistance: 1.8,
    maxDistance: 3,
    azimuth: [-14, 24],
    polar: [65, 82],
    plan: { x: 0, y: 1, w: 1, h: 1, icon: "cup" }
  }
];

const DISCOVERIES = {
  living: {
    photo_frame: {
      category: "MEMORIES",
      title: "The people I keep close",
      description:
        "A collection of moments with people who have made life a little more memorable."
    },

    coffee_table_book: {
      category: "A LITTLE ABOUT ME",
      title: "Things I enjoy",
      description:
        "I like discovering new places, meeting people, and finding something interesting in the ordinary."
    }
  },

  bedroom: {
    journal: {
      category: "PERSONAL NOTES",
      title: "A few thoughts",
      description:
        "Some things are easier to understand when you write them down. This is where I leave my thoughts, plans, and little reminders."
    }
  },

  cafe: {
    laptop: {
      category: "WORK",
      title: "Whiskers' Cafe",
      description:
        "A little business of my own. Built around good coffee, lovely cats, and the people who make the place special."
    }
  }
};

// HTML elements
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

// Three.js scene
const scene = new THREE.Scene();
scene.background = new THREE.Color("#d9d0c4");

const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 1000);
camera.position.set(5, 3.5, 6);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: false
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

viewer.prepend(renderer.domElement);

// Lighting
scene.add(new THREE.HemisphereLight(0xfff4e6, 0x8c8278, 2.1));

const sunlight = new THREE.DirectionalLight(0xffe6c7, 2.2);
sunlight.position.set(5, 8, 4);
scene.add(sunlight);

// Camera controls
const controls = new OrbitControls(camera, renderer.domElement);

controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.enableRotate = true;
controls.enablePan = false;
controls.enableZoom = true;
controls.minDistance = 2;
controls.maxDistance = 12;

const loader = new GLTFLoader();

let currentModel = null;
let currentRoomIndex = 0;
let loadToken = 0;

// Floor plan
function makeFloorPlan() {
  floorPlan.innerHTML = "";

  ROOMS.forEach((room, index) => {
    const button = document.createElement("button");

    button.className = "plan-room";
    button.type = "button";
    button.dataset.room = room.id;
    button.style.gridColumn = String(room.plan.x + 1);
    button.style.gridRow = String(room.plan.y + 1);

    button.innerHTML = `
      <span class="room-symbol">${symbolFor(room.plan.icon)}</span>
      <span>${room.name}</span>
      <small>${String(index + 1).padStart(2, "0")}</small>
    `;

    button.addEventListener("click", () => enterRoom(index));
    floorPlan.append(button);
  });
}

// Room navigation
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

  if (currentModel) {
    scene.remove(currentModel);
    disposeObject(currentModel);
    currentModel = null;
  }

  roomScreen.classList.add("hidden");
  landingScreen.classList.remove("hidden");
}

// Room symbols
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

// Loading screen
function showLoading(message) {
  loadingText.textContent = message;
  loading.classList.remove("hidden");
}

function hideLoading() {
  loading.classList.add("hidden");
}

// Apply individual room camera settings
function applyRoom(room) {
  const rad = THREE.MathUtils.degToRad;

  camera.fov = room.fov;
  camera.near = 0.1;
  camera.far = 100;

  camera.position.set(...room.position);
  camera.updateProjectionMatrix();

  controls.target.set(...room.target);

  controls.enableRotate = true;
  controls.enablePan = false;
  controls.enableZoom = true;
  controls.enableDamping = true;

  controls.minDistance = room.minDistance;
  controls.maxDistance = room.maxDistance;

  controls.minAzimuthAngle = rad(room.azimuth[0]);
  controls.maxAzimuthAngle = rad(room.azimuth[1]);

  controls.minPolarAngle = rad(room.polar[0]);
  controls.maxPolarAngle = rad(room.polar[1]);

  controls.update();
}

// Remove old model resources
function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) {
      child.geometry.dispose();
    }

    if (child.material) {
      const materials = Array.isArray(child.material)
        ? child.material
        : [child.material];

      materials.forEach((material) => {
        for (const value of Object.values(material)) {
          if (value?.isTexture) {
            value.dispose();
          }
        }

        material.dispose();
      });
    }
  });
}

// Load selected room
function loadRoom(index) {
  const room = ROOMS[index];

  if (!room) return;

  const token = ++loadToken;

  currentRoomIndex = index;

  setActiveRoom(index);
  setSwitcherActive(index);

  roomTitle.textContent = room.name;
  roomDescription.textContent = room.description;

  roomNumber.textContent =
    `${String(index + 1).padStart(2, "0")} / ${String(ROOMS.length).padStart(2, "0")}`;

  showLoading(`Opening ${room.name.toLowerCase()}…`);

  loader.load(
    room.model,

    (gltf) => {
      if (token !== loadToken) {
        disposeObject(gltf.scene);
        return;
      }

      // Remove previous room
      if (currentModel) {
        scene.remove(currentModel);
        disposeObject(currentModel);
        currentModel = null;
      }

      // Add new room
      currentModel = gltf.scene;
      scene.add(currentModel);

      applyRoom(room);

      hideLoading();
    },

    undefined,

    (error) => {
      if (token !== loadToken) return;

      console.error(`Could not load ${room.model}`, error);

      loadingText.textContent =
        `Add ${room.model.replace("/", "")} to the public/models folder to see this room.`;

      loading.classList.remove("hidden");
    }
  );
}

// Camera buttons
document.querySelectorAll(".camera-button").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".camera-button").forEach((item) => {
      item.classList.toggle("active", item === button);
    });

    if (currentModel) {
      applyRoom(ROOMS[currentRoomIndex]);
    }
  });
});

// Home button
document.querySelector("#homeButton").addEventListener("click", returnToPlan);

// Resize viewer
function resize() {
  const width = viewer.clientWidth;
  const height = viewer.clientHeight;

  if (!width || !height) return;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  renderer.setSize(width, height);
}

const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(viewer);

resize();

// Animation loop
function animate() {
  requestAnimationFrame(animate);

  controls.update();
  renderer.render(scene, camera);
}

animate();

// Initialize interface
makeFloorPlan();
makeRoomSwitcher();
