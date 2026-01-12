struct Params {
  intensity: f32,
}

@group(0) @binding(0) var inputTexture: texture_2d<f32>;
@group(0) @binding(1) var outputTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(2) var<uniform> params: Params;

const kernel = array<f32, 9>(
    -2.0, -1.0, 0.0,
    -1.0,  1.0, 1.0,
     0.0,  1.0, 2.0
);

const offsets = array<vec2<i32>, 9>(
    vec2<i32>(-1, -1), vec2<i32>(0, -1), vec2<i32>(1, -1),
    vec2<i32>(-1,  0), vec2<i32>(0,  0), vec2<i32>(1,  0),
    vec2<i32>(-1,  1), vec2<i32>(0,  1), vec2<i32>(1,  1)
);

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
    let dims = textureDimensions(inputTexture);
    
    if (global_id.x >= dims.x || global_id.y >= dims.y) {
        return;
    }
    
    let coord = vec2<i32>(global_id.xy);
    let original = textureLoad(inputTexture, coord, 0);
    var embossed = vec3<f32>(0.0);
    
    for (var i = 0u; i < 9u; i++) {
        let sampleCoord = coord + offsets[i];
        let clampedCoord = clamp(sampleCoord, vec2<i32>(0), vec2<i32>(dims) - vec2<i32>(1));
        let color = textureLoad(inputTexture, clampedCoord, 0).rgb;
        embossed += color * kernel[i];
    }
    
    embossed = embossed + vec3<f32>(0.5);
    embossed = clamp(embossed, vec3<f32>(0.0), vec3<f32>(1.0));
    let result = mix(original.rgb, embossed, params.intensity);
    
    textureStore(outputTexture, coord, vec4<f32>(result, original.a));
}

