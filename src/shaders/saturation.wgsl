struct Params {
  intensity: f32, // 0 to 2
}

@group(0) @binding(0) var inputTexture: texture_2d<f32>;
@group(0) @binding(1) var outputTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
    let dims = textureDimensions(inputTexture);
    
    if (global_id.x >= dims.x || global_id.y >= dims.y) {
        return;
    }
    
    let coord = vec2<i32>(global_id.xy);
    let color = textureLoad(inputTexture, coord, 0);
    
    // 计算灰度值
    let gray = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
    let grayVec = vec3<f32>(gray, gray, gray);
    
    // 饱和度调整：在灰度和原色之间插值
    let result = clamp(mix(grayVec, color.rgb, params.intensity), vec3<f32>(0.0), vec3<f32>(1.0));
    
    textureStore(outputTexture, coord, vec4<f32>(result, color.a));
}

