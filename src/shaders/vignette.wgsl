struct Params {
  intensity: f32, // 0 to 1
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
    
    // 计算归一化坐标 (0-1)
    let uv = vec2<f32>(global_id.xy) / vec2<f32>(dims);
    
    // 计算到中心的距离
    let center = vec2<f32>(0.5, 0.5);
    let dist = distance(uv, center);
    
    // 暗角效果：使用平滑的衰减曲线
    // 距离越远，越暗
    let radius = 0.75; // 暗角开始的半径
    let softness = 0.45; // 过渡柔和度
    let vignette = 1.0 - smoothstep(radius - softness, radius + softness, dist * (1.0 + params.intensity));
    
    let result = color.rgb * vignette;
    
    textureStore(outputTexture, coord, vec4<f32>(result, color.a));
}

