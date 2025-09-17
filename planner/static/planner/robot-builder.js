// Robot Builder - Live System with Cultural Outfits
let robotConfig = {
  outfit: 'default'  // Default robot outfit
};

// Robot Outfit Mapping
const ROBOT_OUTFITS = {
  default: {
    name: 'Default Robot',
    color: '#6b7280',
    description: 'Standard robot appearance'
  },
  sari: {
    name: 'Sari',
    color: '#ef4444',
    description: 'Traditional Indian attire'
  },
  kimono: {
    name: 'Kimono',
    color: '#3b82f6',
    description: 'Traditional Japanese garment'
  },
  thobe: {
    name: 'Thobe',
    color: '#ffffff',
    description: 'Traditional Gulf region attire'
  },
  hanbok: {
    name: 'Hanbok',
    color: '#a855f7',
    description: 'Traditional Korean dress'
  },
  kilt: {
    name: 'Kilt',
    color: '#10b981',
    description: 'Traditional Scottish garment'
  }
};

function initRobotBuilder() {
  // Load saved config
  const savedConfig = localStorage.getItem('travelbuddy_robot_config');
  if (savedConfig) {
    robotConfig = { ...robotConfig, ...JSON.parse(savedConfig) };
  }

  // Apply saved config to UI
  applyRobotConfig();

  // Outfit selection
  document.querySelectorAll('.outfit-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      // Remove active state from all outfit buttons
      document.querySelectorAll('.outfit-btn').forEach(b => {
        b.classList.remove('border-primary-400', 'bg-primary-500/20');
        b.classList.add('border-transparent');
      });
      
      // Add active state to clicked button
      this.classList.add('border-primary-400', 'bg-primary-500/20');
      this.classList.remove('border-transparent');
      
      robotConfig.outfit = this.dataset.outfit;
      updateRobotLive();
    });
  });

  // Action buttons
  document.getElementById('randomize-robot').addEventListener('click', randomizeRobot);
  document.getElementById('reset-robot').addEventListener('click', resetRobot);
  document.getElementById('create-robot').addEventListener('click', createRobot);
  document.getElementById('download-robot').addEventListener('click', downloadRobot);
}

function updateRobotLive() {
  try {
    // Update robot appearance based on selected outfit
    updateRobotOutfit();
    
    console.log('Robot updated live with config:', robotConfig);
  } catch (error) {
    console.error('Error updating robot:', error);
  }
}

function updateRobotOutfit() {
  const outfitOverlay = document.getElementById('outfit-overlay');
  if (!outfitOverlay) return;

  // Clear existing outfit
  outfitOverlay.innerHTML = '';

  const outfit = ROBOT_OUTFITS[robotConfig.outfit];
  if (!outfit) return;

  // Create outfit visual elements
  if (robotConfig.outfit === 'sari') {
    // Sari - red flowing fabric
    const sariElement = document.createElement('div');
    sariElement.className = 'absolute inset-0 pointer-events-none';
    sariElement.innerHTML = `
      <div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-20 h-32 bg-gradient-to-b from-red-500 to-red-600 rounded-t-full opacity-80"></div>
      <div class="absolute top-8 left-1/2 transform -translate-x-1/2 w-16 h-24 bg-gradient-to-b from-red-400 to-red-500 rounded-t-full opacity-70"></div>
    `;
    outfitOverlay.appendChild(sariElement);
  } else if (robotConfig.outfit === 'kimono') {
    // Kimono - blue traditional garment
    const kimonoElement = document.createElement('div');
    kimonoElement.className = 'absolute inset-0 pointer-events-none';
    kimonoElement.innerHTML = `
      <div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-24 h-32 bg-gradient-to-b from-blue-500 to-blue-600 rounded-t-lg opacity-80"></div>
      <div class="absolute top-4 left-1/2 transform -translate-x-1/2 w-20 h-28 bg-gradient-to-b from-blue-400 to-blue-500 rounded-t-lg opacity-70"></div>
    `;
    outfitOverlay.appendChild(kimonoElement);
  } else if (robotConfig.outfit === 'thobe') {
    // Thobe - white traditional garment
    const thobeElement = document.createElement('div');
    thobeElement.className = 'absolute inset-0 pointer-events-none';
    thobeElement.innerHTML = `
      <div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-24 h-32 bg-gradient-to-b from-white to-gray-100 rounded-t-lg opacity-90"></div>
      <div class="absolute top-4 left-1/2 transform -translate-x-1/2 w-20 h-28 bg-gradient-to-b from-gray-50 to-white rounded-t-lg opacity-80"></div>
    `;
    outfitOverlay.appendChild(thobeElement);
  } else if (robotConfig.outfit === 'hanbok') {
    // Hanbok - purple traditional dress
    const hanbokElement = document.createElement('div');
    hanbokElement.className = 'absolute inset-0 pointer-events-none';
    hanbokElement.innerHTML = `
      <div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-22 h-32 bg-gradient-to-b from-purple-500 to-pink-500 rounded-t-lg opacity-80"></div>
      <div class="absolute top-4 left-1/2 transform -translate-x-1/2 w-18 h-28 bg-gradient-to-b from-purple-400 to-pink-400 rounded-t-lg opacity-70"></div>
    `;
    outfitOverlay.appendChild(hanbokElement);
  } else if (robotConfig.outfit === 'kilt') {
    // Kilt - green tartan pattern
    const kiltElement = document.createElement('div');
    kiltElement.className = 'absolute inset-0 pointer-events-none';
    kiltElement.innerHTML = `
      <div class="absolute top-0 left-1/2 transform -translate-x-1/2 w-24 h-32 bg-gradient-to-b from-green-500 to-blue-500 rounded-t-lg opacity-80"></div>
      <div class="absolute top-4 left-1/2 transform -translate-x-1/2 w-20 h-28 bg-gradient-to-b from-green-400 to-blue-400 rounded-t-lg opacity-70"></div>
    `;
    outfitOverlay.appendChild(kiltElement);
  }
  // Default outfit shows no overlay (just the base robot)
}

function applyRobotConfig() {
  // Apply outfit selection
  document.querySelectorAll('.outfit-btn').forEach(btn => {
    btn.classList.remove('border-primary-400', 'bg-primary-500/20');
    btn.classList.add('border-transparent');
    if (btn.dataset.outfit === robotConfig.outfit) {
      btn.classList.add('border-primary-400', 'bg-primary-500/20');
      btn.classList.remove('border-transparent');
    }
  });
}

function randomizeRobot() {
  const outfits = Object.keys(ROBOT_OUTFITS);
  robotConfig.outfit = outfits[Math.floor(Math.random() * outfits.length)];
  applyRobotConfig();
  updateRobotLive();
}

function resetRobot() {
  robotConfig.outfit = 'default';
  applyRobotConfig();
  updateRobotLive();
}

function createRobot() {
  // Save robot config to localStorage
  localStorage.setItem('travelbuddy_robot_config', JSON.stringify(robotConfig));
  
  // Show success message
  const successDiv = document.getElementById('robot-success');
  if (successDiv) {
    successDiv.classList.remove('hidden');
    setTimeout(() => {
      successDiv.classList.add('hidden');
    }, 3000);
  }
  
  console.log('Robot created and saved:', robotConfig);
}

function downloadRobot() {
  // Create a simple canvas representation of the robot
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  const ctx = canvas.getContext('2d');
  
  // Draw robot base
  ctx.fillStyle = '#6b7280';
  ctx.fillRect(150, 200, 100, 80);
  
  // Draw robot head
  ctx.fillStyle = '#9ca3af';
  ctx.beginPath();
  ctx.arc(200, 150, 50, 0, 2 * Math.PI);
  ctx.fill();
  
  // Draw eyes
  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.arc(185, 140, 5, 0, 2 * Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(215, 140, 5, 0, 2 * Math.PI);
  ctx.fill();
  
  // Draw outfit if not default
  if (robotConfig.outfit !== 'default') {
    const outfit = ROBOT_OUTFITS[robotConfig.outfit];
    ctx.fillStyle = outfit.color;
    ctx.fillRect(140, 200, 120, 100);
  }
  
  // Download as PNG
  const link = document.createElement('a');
  link.download = 'travel-robot.png';
  link.href = canvas.toDataURL();
  link.click();
}

// Initialize robot builder when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  initRobotBuilder();
});
