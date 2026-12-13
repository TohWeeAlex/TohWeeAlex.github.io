// Shared 3D model viewer for the ThreeJS demo page.
// Each viewer waits until it scrolls into view before it downloads anything,
// and all viewers on the page share one copy of the studio HDR.

import * as THREE from 'three';

import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const ASSET_PATH = '../../Elements/3DModels/';
const LOADING_ICON = '../../Elements/cupertino_activity_indicator.gif';

// The models are compressed with meshopt, so the loader needs the meshopt decoder.
const gltfLoader = new GLTFLoader().setPath( ASSET_PATH ).setMeshoptDecoder( MeshoptDecoder );

// The 2k studio HDR lights the models and is also the visible background.
// It is downloaded once and shared by every viewer on the page.
let studioPromise = null;

function loadStudio() {

	if ( studioPromise === null ) {

		studioPromise = new RGBELoader().setPath( ASSET_PATH ).loadAsync( 'colorful_studio_2k.hdr' ).then( function ( texture ) {

			texture.mapping = THREE.EquirectangularReflectionMapping;
			return texture;

		} );

	}

	return studioPromise;

}

function viewerWidth() {

	return window.innerWidth / 1.5;

}

function viewerHeight() {

	return window.innerHeight / 1.5;

}

export function createViewer( { id, title, model, cameraPosition, target = [ 0, 0.05, 0 ] } ) {

	const content = document.getElementById( 'content' );
	// This initiates the main 'div' element
	const mainContainer = document.createElement( 'div' );
	mainContainer.className = 'container-fluid pt-3 pb-3';
	content.appendChild( mainContainer );
	// Add title to the artwork
	const heading = document.createElement( 'h1' );
	heading.textContent = title;
	heading.className = 'display-5 text-center';
	mainContainer.appendChild( heading );
	// This initiates the 'div' element containing the rendering canvas
	const container = document.createElement( 'div' );
	container.className = 'container-fluid d-flex justify-content-center align-items-center';
	container.id = id;
	mainContainer.appendChild( container );
	// This initiates Loading 'img'
	const loadingIcon = document.createElement( 'img' );
	loadingIcon.src = LOADING_ICON;
	loadingIcon.id = 'loading-icon-' + id;
	loadingIcon.className = 'loading-icon';
	loadingIcon.alt = 'Loading 3D model';
	container.appendChild( loadingIcon );

	const camera = new THREE.PerspectiveCamera( 30, viewerWidth() / viewerHeight(), 0.01, 20 );
	camera.position.set( ...cameraPosition );

	const scene = new THREE.Scene();

	const renderer = new THREE.WebGLRenderer( { antialias: true } );
	// Cap the pixel ratio at 2 so high-density phones do not render 9x the pixels
	renderer.setPixelRatio( Math.min( window.devicePixelRatio, 2 ) );
	renderer.setSize( viewerWidth(), viewerHeight() );
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1;
	renderer.useLegacyLights = false;
	container.appendChild( renderer.domElement );

	function render() {

		renderer.render( scene, camera );

	}

	const controls = new OrbitControls( camera, renderer.domElement );
	controls.addEventListener( 'change', render ); // use if there is no animation loop
	controls.minDistance = 0.1;
	controls.maxDistance = 5;
	controls.target.set( ...target );
	controls.update();

	window.addEventListener( 'resize', function () {

		camera.aspect = viewerWidth() / viewerHeight();
		camera.updateProjectionMatrix();

		renderer.setSize( viewerWidth(), viewerHeight() );

		render();

	} );

	function load() {

		loadStudio()
			.then( function ( texture ) {

				scene.background = texture;
				scene.environment = texture;

				render();

				return gltfLoader.loadAsync( model );

			} )
			.then( function ( gltf ) {

				scene.add( gltf.scene );

				render();

				loadingIcon.remove();

			} )
			.catch( function ( error ) {

				console.error( 'Could not load ' + model, error );

				const message = document.createElement( 'p' );
				message.className = 'position-absolute text-center';
				message.textContent = 'Sorry, this 3D model could not be loaded. Please refresh the page to try again.';
				loadingIcon.replaceWith( message );

			} );

	}

	// Start downloading when the viewer first appears on screen
	const observer = new IntersectionObserver( function ( entries ) {

		if ( entries.some( ( entry ) => entry.isIntersecting ) ) {

			observer.disconnect();
			load();

		}

	} );

	observer.observe( container );

	render();

}
