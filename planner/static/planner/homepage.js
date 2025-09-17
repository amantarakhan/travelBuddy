// Register GSAP ScrollTrigger plugin
gsap.registerPlugin(ScrollTrigger);

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
  // Hero animations - only animate specific elements, not global
  gsap.timeline()
    .from('#hero .animate-fade-in-up', {
      duration: 1,
      y: 50,
      opacity: 0,
      ease: 'power3.out',
      stagger: 0.2
    });

  // Features section animation (optimized)
  gsap.from('#how .group', {
    scrollTrigger: {
      trigger: '#how',
      start: 'top 85%',
      end: 'bottom 20%',
      toggleActions: 'play none none reverse',
      once: true
    },
    duration: 0.6,
    y: 30,
    opacity: 0,
    ease: 'power2.out',
    stagger: 0.05
  });

  // Testimonials animation (optimized)
  gsap.from('#reviews .bg-gradient-to-br', {
    scrollTrigger: {
      trigger: '#reviews',
      start: 'top 85%',
      end: 'bottom 20%',
      toggleActions: 'play none none reverse',
      once: true
    },
    duration: 0.6,
    y: 30,
    opacity: 0,
    ease: 'power2.out',
    stagger: 0.05
  });

  // Avatar section animation (optimized)
  gsap.from('#builder .grid > div', {
    scrollTrigger: {
      trigger: '#builder',
      start: 'top 85%',
      end: 'bottom 20%',
      toggleActions: 'play none none reverse',
      once: true
    },
    duration: 0.6,
    y: 30,
    opacity: 0,
    ease: 'power2.out',
    stagger: 0.1
  });

  // Floating animation for hero elements (optimized)
  gsap.to('.animate-float', {
    y: -10, // Reduced movement
    duration: 4, // Slower for smoother performance
    ease: 'power1.inOut',
    yoyo: true,
    repeat: -1
  });

  // Parallax effect for hero video (optimized)
  gsap.to('.absolute.inset-0.z-0', {
    scrollTrigger: {
      trigger: 'section',
      start: 'top top',
      end: 'bottom top',
      scrub: 0.5, // Reduced from 1 for smoother performance
      invalidateOnRefresh: true
    },
    y: -50, // Reduced from -100
    ease: 'none'
  });

  // Performance optimizations
  // Pause animations when tab is hidden
  document.addEventListener('visibilitychange', function() {
    if (document.hidden) {
      gsap.globalTimeline.pause();
    } else {
      gsap.globalTimeline.resume();
    }
  });

  // Throttle scroll events
  let scrollTimeout;
  window.addEventListener('scroll', function() {
    if (scrollTimeout) {
      clearTimeout(scrollTimeout);
    }
    scrollTimeout = setTimeout(function() {
      // Scroll handling code here if needed
    }, 16); // ~60fps
  });

  // Optimize image loading
  const images = document.querySelectorAll('img[loading="lazy"]');
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src || img.src;
          img.classList.remove('lazy');
          observer.unobserve(img);
        }
      });
    });

    images.forEach(img => imageObserver.observe(img));
  }
  
  // Smooth scrolling for navigation links
  setupSmoothScrolling();
  
  // Setup Learn More smooth scroll with analytics
  setupLearnMoreScroll();
});

// Smooth scrolling setup
function setupSmoothScrolling() {
  // Smooth scroll for anchor links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      const targetElement = document.querySelector(targetId);
      
      if (targetElement) {
        e.preventDefault();
        targetElement.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });
  });
}

// Destinations Carousel
let currentSlide = 0;
const totalSlides = 12;
const carousel = document.getElementById('destinations-carousel');
const dots = document.querySelectorAll('#carousel-dots button');

function updateCarousel() {
  const cardWidth = 320; // w-80 = 320px
  const gap = 24; // space-x-6 = 24px
  const translateX = -currentSlide * (cardWidth + gap);
  carousel.style.transform = `translateX(${translateX}px)`;
  
  // Update dots with proper ARIA states
  dots.forEach((dot, index) => {
    const isActive = index === currentSlide;
    dot.setAttribute('aria-selected', isActive);
    
    if (isActive) {
      dot.classList.remove('bg-gray-300', 'hover:bg-primary-300');
      dot.classList.add('bg-primary-500');
    } else {
      dot.classList.remove('bg-primary-500');
      dot.classList.add('bg-gray-300', 'hover:bg-primary-300');
    }
  });
}

// Preload adjacent images for smooth transitions
function preloadAdjacentImages() {
  const images = carousel.querySelectorAll('img');
  const prevIndex = (currentSlide - 1 + totalSlides) % totalSlides;
  const nextIndex = (currentSlide + 1) % totalSlides;
  
  // Preload previous and next images
  if (images[prevIndex]) {
    const prevImg = new Image();
    prevImg.src = images[prevIndex].src;
  }
  if (images[nextIndex]) {
    const nextImg = new Image();
    nextImg.src = images[nextIndex].src;
  }
}

// Carousel navigation
document.getElementById('next-destination').addEventListener('click', () => {
  currentSlide = (currentSlide + 1) % totalSlides;
  updateCarousel();
  preloadAdjacentImages();
});

document.getElementById('prev-destination').addEventListener('click', () => {
  currentSlide = (currentSlide - 1 + totalSlides) % totalSlides;
  updateCarousel();
  preloadAdjacentImages();
});

// Dot navigation
dots.forEach((dot, index) => {
  dot.addEventListener('click', () => {
    currentSlide = index;
    updateCarousel();
    preloadAdjacentImages();
  });
});

// Initialize carousel and preload images
if (carousel && dots.length > 0) {
  updateCarousel();
  preloadAdjacentImages();
}

// Auto-play carousel
setInterval(() => {
  currentSlide = (currentSlide + 1) % totalSlides;
  updateCarousel();
}, 5000);

// Avatar customization interactions
document.querySelectorAll('#avatar button').forEach(button => {
  button.addEventListener('click', function() {
    // Remove active state from siblings
    this.parentElement.querySelectorAll('button').forEach(btn => {
      btn.classList.remove('bg-white/20', 'border-primary-400');
      btn.classList.add('bg-white/10', 'border-white/20');
    });
    
    // Add active state to clicked button
    this.classList.remove('bg-white/10', 'border-white/20');
    this.classList.add('bg-white/20', 'border-primary-400');
    
    // Add visual feedback
    gsap.to(this, {
      scale: 0.95,
      duration: 0.1,
      yoyo: true,
      repeat: 1
    });
  });
});

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      gsap.to(window, {
        duration: 1,
        scrollTo: {
          y: target,
          offsetY: 80
        },
        ease: 'power3.inOut'
      });
    }
  });
});

// Intersection Observer for fade-in animations
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('animate-fade-in-up');
    }
  });
}, observerOptions);

// Observe elements for animation
document.querySelectorAll('section > div').forEach(el => {
  observer.observe(el);
});

// Performance optimization: Lazy load images
const imageObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const img = entry.target;
      img.src = img.dataset.src || img.src;
      img.classList.remove('lazy');
      imageObserver.unobserve(img);
    }
  });
});

document.querySelectorAll('img[data-src]').forEach(img => {
  imageObserver.observe(img);
});

// Accessibility: Keyboard navigation for carousel
document.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') {
    document.getElementById('prev-destination').click();
  } else if (e.key === 'ArrowRight') {
    document.getElementById('next-destination').click();
  }
});

  // Accessibility: Focus management and keyboard navigation
  document.querySelectorAll('button, a, input, select').forEach(element => {
    element.addEventListener('focus', function() {
      this.style.outline = '2px solid #10b981'; // Updated to green theme
      this.style.outlineOffset = '2px';
    });
    
    element.addEventListener('blur', function() {
      this.style.outline = 'none';
    });
  });

  // Keyboard navigation for carousel
  document.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowLeft') {
      document.getElementById('prev-destination').click();
    } else if (e.key === 'ArrowRight') {
      document.getElementById('next-destination').click();
    }
  });

  // Skip to main content functionality
  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.textContent = 'Skip to main content';
  skipLink.className = 'sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 bg-primary-600 text-white px-4 py-2 rounded-lg z-50';
  document.body.insertBefore(skipLink, document.body.firstChild);

  // ARIA labels for interactive elements
  document.querySelectorAll('.skin-tone-btn, .hair-color-btn, .accessory-btn').forEach(btn => {
    const label = btn.getAttribute('data-tone') || btn.getAttribute('data-color') || btn.getAttribute('data-accessory');
    btn.setAttribute('aria-label', `Select ${label}`);
  });

  // High contrast mode support
  if (window.matchMedia('(prefers-contrast: high)').matches) {
    document.documentElement.classList.add('high-contrast');
  }

  // Reduced motion support
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.globalTimeline.timeScale(0.1);
    document.documentElement.classList.add('reduced-motion');
  }

  // Robot Builder - Live System with Cultural Outfits
  let robotConfig = {
    outfit: 'default'  // Default robot outfit
  };

  // Tourist Avatar Model Mapping - Updated for travel-themed human model
  const AVATAR_MAPPING = {
    materials: {
      skin: 'Skin',
      hair: 'Hair', 
      brows: 'Brows',
      lips: 'Lips',
      eyesWhite: 'EyesWhite',
      iris: 'Iris',
      outfit: 'Outfit',
      shoes: 'Shoes',
      bag: 'Bag',
      hat: 'Hat'
    },
    nodes: {
      gender: {
        male: 'Body_Male',
        female: 'Body_Female'
      },
      hair: {
        short: 'Hair_Short',
        medium: 'Hair_Medium', 
        long: 'Hair_Long',
        curly: 'Hair_Curly',
        ponytail: 'Hair_Ponytail',
        buzz: 'Hair_Buzz'
      },
      outfits: {
        'tshirt-shorts': 'Outfit_TShirtShorts',
        'polo-chinos': 'Outfit_PoloChinos',
        'sundress': 'Outfit_Sundress',
        'hoodie-jeans': 'Outfit_HoodieJeans',
        'techwear': 'Outfit_Techwear',
        'local-sari': 'Outfit_LocalSari',
        'local-thobe': 'Outfit_LocalThobe',
        'local-kimono': 'Outfit_LocalKimono'
      },
      accessories: {
        camera: 'Prop_Camera',
        backpack: 'Prop_Backpack',
        sunglasses: 'Prop_Sunglasses',
        map: 'Prop_Map',
        cap: 'Prop_Cap',
        'bucket-hat': 'Prop_BucketHat',
        visor: 'Prop_Visor'
      }
    }
  };

  // Fallback mapping for different model naming conventions
  const FALLBACK_MAPPING = {
    materials: {
      skin: ['Skin', 'skin', 'Body', 'body', 'Human', 'human'],
      hair: ['Hair', 'hair', 'Head', 'head'],
      brows: ['Brows', 'brows', 'Eyebrows', 'eyebrows'],
      lips: ['Lips', 'lips', 'Mouth', 'mouth'],
      eyesWhite: ['EyesWhite', 'eyesWhite', 'Eyes', 'eyes', 'EyeWhite', 'eyeWhite'],
      iris: ['Iris', 'iris', 'EyeColor', 'eyeColor'],
      outfit: ['Outfit', 'outfit', 'Clothes', 'clothes', 'Clothing', 'clothing']
    }
  };

  // Realistic human color mappings with sRGB correction
  const SKIN_COLORS = {
    light: '#fdbcb4',        // Light Caucasian
    'medium-light': '#e8a598', // Medium-light mixed
    medium: '#d08b5b',        // Medium olive/tan
    'medium-dark': '#ae5d29', // Medium-dark Hispanic/Middle Eastern
    dark: '#8b4513',          // Dark African American
    'very-dark': '#654321'    // Very dark African
  };

  const HAIR_COLORS = {
    black: '#2c1810',        // Natural black
    brown: '#8b4513',        // Natural brown
    blonde: '#f4e4bc',       // Natural blonde
    red: '#a0522d',          // Natural red
    gray: '#808080',         // Natural gray
    white: '#f5f5f5'         // Natural white
  };

  // sRGB color conversion helper
  function sRGBToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function hexToSRGB(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return [sRGBToLinear(r), sRGBToLinear(g), sRGBToLinear(b), 1.0];
  }

  let modelViewer = null;
  let isModelLoaded = false;

  // Helper function to find materials with fallback
  function findMaterial(materialName) {
    if (!modelViewer?.model?.materials) return null;
    
    // Try exact match first
    let material = modelViewer.model.materials.find(mat => mat.name === materialName);
    if (material) return material;
    
    // Try fallback names
    const fallbackNames = FALLBACK_MAPPING.materials[materialName] || [];
    for (const fallbackName of fallbackNames) {
      material = modelViewer.model.materials.find(mat => mat.name === fallbackName);
      if (material) return material;
    }
    
    console.warn(`Material '${materialName}' not found in model`);
    return null;
  }

  // Helper function to find nodes with fallback
  function findNode(nodeName) {
    if (!modelViewer?.model) return null;
    
    const node = modelViewer.model.getElementByName(nodeName);
    if (node) return node;
    
    console.warn(`Node '${nodeName}' not found in model`);
    return null;
  }

  // Initialize avatar builder
  function initAvatarBuilder() {
    // Get model viewer reference
    modelViewer = document.getElementById('buddyViewer');
    if (!modelViewer) {
      console.error('Model viewer not found');
      return;
    }

    // Set up model viewer event listeners
    modelViewer.addEventListener('load', onModelLoaded);
    modelViewer.addEventListener('error', onModelError);

    // Load saved config
    const savedConfig = localStorage.getItem('travelbuddy_avatar_config');
    if (savedConfig) {
      avatarConfig = { ...avatarConfig, ...JSON.parse(savedConfig) };
    }

    // Gender selection (button-based)
    document.querySelectorAll('.gender-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        // Remove active state from all gender buttons
        document.querySelectorAll('.gender-btn').forEach(b => {
          b.classList.remove('border-primary-400', 'bg-primary-500/20');
          b.classList.add('border-transparent');
        });
        
        // Add active state to clicked button
        this.classList.add('border-primary-400', 'bg-primary-500/20');
        this.classList.remove('border-transparent');
        
        avatarConfig.gender = this.dataset.gender;
        updateAvatarLive();
      });
    });

    // Skin tone selection
    document.querySelectorAll('.skin-tone-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.skin-tone-btn').forEach(b => b.classList.remove('border-primary-400'));
        this.classList.add('border-primary-400');
        avatarConfig.skinTone = this.dataset.tone;
        updateAvatarLive();
      });
    });

    // Hair style selection (button-based)
    document.querySelectorAll('.hair-style-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        // Remove active state from all hair style buttons
        document.querySelectorAll('.hair-style-btn').forEach(b => {
          b.classList.remove('border-primary-400', 'bg-primary-500/20');
          b.classList.add('border-transparent');
        });
        
        // Add active state to clicked button
        this.classList.add('border-primary-400', 'bg-primary-500/20');
        this.classList.remove('border-transparent');
        
        avatarConfig.hairStyle = this.dataset.style;
        updateAvatarLive();
      });
    });

    // Hair color selection
    document.querySelectorAll('.hair-color-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.hair-color-btn').forEach(b => b.classList.remove('border-primary-400'));
        this.classList.add('border-primary-400');
        avatarConfig.hairColor = this.dataset.color;
        updateAvatarLive();
      });
    });

    // Cultural outfit selection (button-based)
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
        
        avatarConfig.culturalOutfit = this.dataset.outfit;
        updateAvatarLive();
      });
    });

    // Accessories selection (button-based)
    document.querySelectorAll('.accessory-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        this.classList.toggle('border-primary-400');
        this.classList.toggle('bg-primary-500/20');
        
        const accessory = this.dataset.accessory;
        if (avatarConfig.accessories.includes(accessory)) {
          avatarConfig.accessories = avatarConfig.accessories.filter(a => a !== accessory);
        } else {
          avatarConfig.accessories.push(accessory);
        }
        updateAvatarLive();
      });
    });

    // Action buttons
    document.getElementById('randomize-avatar').addEventListener('click', randomizeAvatar);
    document.getElementById('reset-avatar').addEventListener('click', resetAvatar);
    document.getElementById('create-avatar').addEventListener('click', createAvatar);
    document.getElementById('download-avatar').addEventListener('click', downloadAvatar);

    // Set initial selections
    applyAvatarConfig();
  }

  // Model viewer event handlers
  function onModelLoaded() {
    console.log('3D model loaded successfully');
    isModelLoaded = true;
    
    // Hide loading overlay
    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
    }

    // Apply current configuration
    updateAvatarLive();
  }

  function onModelError(event) {
    console.error('Failed to load 3D model:', event.detail);
    isModelLoaded = false;
    
    // Hide loading overlay and show error
    const loadingOverlay = document.getElementById('loading-overlay');
    const errorOverlay = document.getElementById('error-overlay');
    
    if (loadingOverlay) {
      loadingOverlay.style.display = 'none';
    }
    if (errorOverlay) {
      errorOverlay.classList.remove('hidden');
    }
  }

  // Live avatar update function
  function updateAvatarLive() {
    if (!isModelLoaded || !modelViewer) {
      console.log('Model not loaded yet, skipping update');
      return;
    }

    try {
      // Get the model's scene
      const model = modelViewer.model;
      if (!model) {
        console.log('Model not available yet');
        return;
      }

      // Update gender (show/hide body meshes)
      updateGenderNodes();
      
      // Update skin tone
      updateSkinTone();
      
      // Update hair style and color
      updateHairStyle();
      updateHairColor();
      
      // Update cultural outfit
      updateCulturalOutfit();
      
      // Update accessories
      updateAccessories();

      console.log('Avatar updated live with config:', avatarConfig);
    } catch (error) {
      console.error('Error updating avatar:', error);
    }
  }

  function updateGenderNodes() {
    // Hide all gender nodes first
    Object.values(AVATAR_MAPPING.nodes.gender).forEach(nodeName => {
      const node = findNode(nodeName);
      if (node) {
        node.visible = false;
      }
    });

    // Show selected gender node
    const selectedGenderNode = AVATAR_MAPPING.nodes.gender[avatarConfig.gender];
    const genderNode = findNode(selectedGenderNode);
    if (genderNode) {
      genderNode.visible = true;
    }
  }

  function updateSkinTone() {
    const skinColor = SKIN_COLORS[avatarConfig.skinTone];
    if (skinColor) {
      const sRGBColor = hexToSRGB(skinColor);
      
      // Update skin material color with sRGB correction
      const skinMaterial = findMaterial(AVATAR_MAPPING.materials.skin);
      if (skinMaterial) {
        skinMaterial.pbrMetallicRoughness.setBaseColorFactor(sRGBColor);
      }
      
      // Update related materials (brows, lips) with slight variations
      const browsMaterial = findMaterial(AVATAR_MAPPING.materials.brows);
      if (browsMaterial) {
        const browsColor = [...sRGBColor];
        browsColor[0] *= 0.8; // Darker for eyebrows
        browsColor[1] *= 0.8;
        browsColor[2] *= 0.8;
        browsMaterial.pbrMetallicRoughness.setBaseColorFactor(browsColor);
      }
      
      const lipsMaterial = findMaterial(AVATAR_MAPPING.materials.lips);
      if (lipsMaterial) {
        const lipsColor = [...sRGBColor];
        lipsColor[0] = Math.min(1.0, lipsColor[0] * 1.2); // Slightly more red for lips
        lipsMaterial.pbrMetallicRoughness.setBaseColorFactor(lipsColor);
      }
    }
  }

  function updateHairStyle() {
    // Hide all hair nodes first
    Object.values(AVATAR_MAPPING.nodes.hair).forEach(nodeName => {
      const node = findNode(nodeName);
      if (node) {
        node.visible = false;
      }
    });

    // Show selected hair style
    const selectedHairNode = AVATAR_MAPPING.nodes.hair[avatarConfig.hairStyle];
    const hairNode = findNode(selectedHairNode);
    if (hairNode) {
      hairNode.visible = true;
    }
  }

  function updateHairColor() {
    const hairColor = HAIR_COLORS[avatarConfig.hairColor];
    if (hairColor) {
      const sRGBColor = hexToSRGB(hairColor);
      
      // Update hair material color with sRGB correction
      const hairMaterial = findMaterial(AVATAR_MAPPING.materials.hair);
      if (hairMaterial) {
        hairMaterial.pbrMetallicRoughness.setBaseColorFactor(sRGBColor);
      }
      
      // Update eyebrows with same color
      const browsMaterial = findMaterial(AVATAR_MAPPING.materials.brows);
      if (browsMaterial) {
        browsMaterial.pbrMetallicRoughness.setBaseColorFactor(sRGBColor);
      }
    }
  }

  function updateCulturalOutfit() {
    // Hide all outfit nodes first
    Object.values(AVATAR_MAPPING.nodes.outfits).forEach(nodeName => {
      const node = findNode(nodeName);
      if (node) {
        node.visible = false;
      }
    });

    // Show selected outfit
    const selectedOutfitNode = AVATAR_MAPPING.nodes.outfits[avatarConfig.culturalOutfit];
    const outfitNode = findNode(selectedOutfitNode);
    if (outfitNode) {
      outfitNode.visible = true;
    }
  }

  function updateAccessories() {
    // Hide all accessory nodes first
    Object.values(AVATAR_MAPPING.nodes.accessories).forEach(nodeName => {
      const node = findNode(nodeName);
      if (node) {
        node.visible = false;
      }
    });

    // Show selected accessories
    avatarConfig.accessories.forEach(accessory => {
      const accessoryNode = AVATAR_MAPPING.nodes.accessories[accessory];
      const node = findNode(accessoryNode);
      if (node) {
        node.visible = true;
      }
    });
  }

  function applyAvatarConfig() {
    // Apply gender selection
    document.querySelectorAll('.gender-btn').forEach(btn => {
      btn.classList.remove('border-primary-400', 'bg-primary-500/20');
      btn.classList.add('border-transparent');
      if (btn.dataset.gender === avatarConfig.gender) {
        btn.classList.add('border-primary-400', 'bg-primary-500/20');
        btn.classList.remove('border-transparent');
      }
    });
    
    // Apply skin tone selection
    const skinBtn = document.querySelector(`.skin-tone-btn[data-tone="${avatarConfig.skinTone}"]`);
    if (skinBtn) {
      document.querySelectorAll('.skin-tone-btn').forEach(b => b.classList.remove('border-primary-400'));
      skinBtn.classList.add('border-primary-400');
    }

    // Apply hair style selection
    document.querySelectorAll('.hair-style-btn').forEach(btn => {
      btn.classList.remove('border-primary-400', 'bg-primary-500/20');
      btn.classList.add('border-transparent');
      if (btn.dataset.style === avatarConfig.hairStyle) {
        btn.classList.add('border-primary-400', 'bg-primary-500/20');
        btn.classList.remove('border-transparent');
      }
    });
    
    // Apply hair color selection
    const hairBtn = document.querySelector(`.hair-color-btn[data-color="${avatarConfig.hairColor}"]`);
    if (hairBtn) {
      document.querySelectorAll('.hair-color-btn').forEach(b => b.classList.remove('border-primary-400'));
      hairBtn.classList.add('border-primary-400');
    }

    // Apply cultural outfit selection
    document.querySelectorAll('.outfit-btn').forEach(btn => {
      btn.classList.remove('border-primary-400', 'bg-primary-500/20');
      btn.classList.add('border-transparent');
      if (btn.dataset.outfit === avatarConfig.culturalOutfit) {
        btn.classList.add('border-primary-400', 'bg-primary-500/20');
        btn.classList.remove('border-transparent');
      }
    });

    // Apply accessories selection
    document.querySelectorAll('.accessory-btn').forEach(btn => {
      btn.classList.remove('border-primary-400', 'bg-primary-500/20');
      if (avatarConfig.accessories.includes(btn.dataset.accessory)) {
        btn.classList.add('border-primary-400', 'bg-primary-500/20');
      }
    });
  }

  function randomizeAvatar() {
    const genders = ['male', 'female'];
    const skinTones = ['light', 'medium-light', 'medium', 'medium-dark', 'dark', 'very-dark'];
    const hairStyles = ['short', 'medium', 'long', 'curly', 'ponytail', 'buzz'];
    const hairColors = ['black', 'brown', 'blonde', 'red', 'gray', 'white'];
    const outfits = ['tshirt-shorts', 'polo-chinos', 'sundress', 'hoodie-jeans', 'techwear', 'local-sari', 'local-thobe', 'local-kimono'];
    const accessories = ['camera', 'backpack', 'sunglasses', 'map', 'cap', 'bucket-hat', 'visor'];

    avatarConfig.gender = genders[Math.floor(Math.random() * genders.length)];
    avatarConfig.skinTone = skinTones[Math.floor(Math.random() * skinTones.length)];
    avatarConfig.hairStyle = hairStyles[Math.floor(Math.random() * hairStyles.length)];
    avatarConfig.hairColor = hairColors[Math.floor(Math.random() * hairColors.length)];
    avatarConfig.culturalOutfit = outfits[Math.floor(Math.random() * outfits.length)];
    avatarConfig.accessories = accessories.filter(() => Math.random() > 0.5);

    applyAvatarConfig();
    updateAvatarLive();
  }

  function resetAvatar() {
    avatarConfig = {
      gender: 'male',
      skinTone: 'medium',        // Updated default
      hairStyle: 'short',
      hairColor: 'black',
      culturalOutfit: 'tshirt-shorts',  // Travel-themed default
      accessories: []
    };
    applyAvatarConfig();
    updateAvatarLive();
  }

  function createAvatar() {
    // Apply current configuration to the live avatar
    updateAvatarLive();
    
    // Save configuration to localStorage
    localStorage.setItem('travelbuddy_avatar_config', JSON.stringify(avatarConfig));
    
    // Show success message
    const successMsg = document.getElementById('avatar-success');
    if (successMsg) {
      successMsg.classList.remove('hidden');
      
      // Hide success message after 3 seconds
      setTimeout(() => {
        successMsg.classList.add('hidden');
      }, 3000);
    }
    
    console.log('Avatar created and saved with config:', avatarConfig);
  }

  function downloadAvatar() {
    if (!modelViewer) {
      console.error('Model viewer not available for download');
      return;
    }

    try {
      // Capture the current viewport as PNG
      modelViewer.toDataURL().then(dataUrl => {
        const link = document.createElement('a');
        link.download = 'travelbuddy-avatar.png';
        link.href = dataUrl;
        link.click();
      }).catch(error => {
        console.error('Error capturing avatar:', error);
        // Fallback to canvas method
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = 400;
        canvas.height = 400;
        
        ctx.fillStyle = '#10b981';
        ctx.fillRect(0, 0, 400, 400);
        ctx.fillStyle = '#ffffff';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('TravelBuddy Avatar', 200, 200);
        ctx.fillText('Download Feature', 200, 240);
        
        const link = document.createElement('a');
        link.download = 'travelbuddy-avatar.png';
        link.href = canvas.toDataURL();
        link.click();
      });
    } catch (error) {
      console.error('Error downloading avatar:', error);
    }
  }

  // Performance optimizations for 3D viewer
  function setupPerformanceOptimizations() {
    if (!modelViewer) return;

    // Pause auto-rotate when user is interacting
    let interactionTimeout;
    const pauseAutoRotate = () => {
      modelViewer.autoRotate = false;
      clearTimeout(interactionTimeout);
      interactionTimeout = setTimeout(() => {
        modelViewer.autoRotate = true;
      }, 2000); // Resume after 2 seconds of inactivity
    };

    // Listen for user interactions
    modelViewer.addEventListener('camera-change', pauseAutoRotate);
    modelViewer.addEventListener('touchstart', pauseAutoRotate);
    modelViewer.addEventListener('mousedown', pauseAutoRotate);

    // Optimize rendering
    modelViewer.addEventListener('load', () => {
      // Reduce quality for better performance on mobile
      if (window.innerWidth < 768) {
        modelViewer.renderer = modelViewer.renderer || {};
        modelViewer.renderer.outputEncoding = 3001; // sRGBEncoding
      }
    });
  }

  // Initialize avatar builder when DOM is loaded
  if (document.getElementById('avatar-container')) {
    initAvatarBuilder();
    setupPerformanceOptimizations();
  }


