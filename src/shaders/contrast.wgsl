struct Params {
  intensity: f32, // -1 to 1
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
    
    // 对比度调整：围绕中间灰度进行缩放
    // intensity 范围 -1 到 1，转换为乘数 0.5 到 2.0
    let factor = 1.0 + params.intensity;
    let result = clamp((color.rgb - 0.5) * factor + 0.5, vec3<f32>(0.0), vec3<f32>(1.0));
    
    textureStore(outputTexture, coord, vec4<f32>(result, color.a));
}

