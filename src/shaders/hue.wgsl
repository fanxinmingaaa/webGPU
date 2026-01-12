struct Params {
  intensity: f32, // 0 to 360 (degrees)
}

@group(0) @binding(0) var inputTexture: texture_2d<f32>;
@group(0) @binding(1) var outputTexture: texture_storage_2d<rgba8unorm, write>;
@group(0) @binding(2) var<uniform> params: Params;

// RGB to HSL
fn rgb2hsl(rgb: vec3<f32>) -> vec3<f32> {
    let maxC = max(max(rgb.r, rgb.g), rgb.b);
    let minC = min(min(rgb.r, rgb.g), rgb.b);
    let l = (maxC + minC) / 2.0;
    
    if (maxC == minC) {
        return vec3<f32>(0.0, 0.0, l);
    }
    
    let d = maxC - minC;
    let s = select(d / (2.0 - maxC - minC), d / (maxC + minC), l > 0.5);
    
    var h: f32;
    if (maxC == rgb.r) {
        h = (rgb.g - rgb.b) / d + select(0.0, 6.0, rgb.g < rgb.b);
    } else if (maxC == rgb.g) {
        h = (rgb.b - rgb.r) / d + 2.0;
    } else {
        h = (rgb.r - rgb.g) / d + 4.0;
    }
    h /= 6.0;
    
    return vec3<f32>(h, s, l);
}

fn hue2rgb(p: f32, q: f32, t: f32) -> f32 {
    var tt = t;
    if (tt < 0.0) { tt += 1.0; }
    if (tt > 1.0) { tt -= 1.0; }
    if (tt < 1.0/6.0) { return p + (q - p) * 6.0 * tt; }
    if (tt < 1.0/2.0) { return q; }
    if (tt < 2.0/3.0) { return p + (q - p) * (2.0/3.0 - tt) * 6.0; }
    return p;
}

// HSL to RGB
fn hsl2rgb(hsl: vec3<f32>) -> vec3<f32> {
    if (hsl.y == 0.0) {
        return vec3<f32>(hsl.z, hsl.z, hsl.z);
    }
    
    let q = select(hsl.z * (1.0 + hsl.y), hsl.z + hsl.y - hsl.z * hsl.y, hsl.z < 0.5);
    let p = 2.0 * hsl.z - q;
    
    let r = hue2rgb(p, q, hsl.x + 1.0/3.0);
    let g = hue2rgb(p, q, hsl.x);
    let b = hue2rgb(p, q, hsl.x - 1.0/3.0);
    
    return vec3<f32>(r, g, b);
}

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) global_id: vec3<u32>) {
    let dims = textureDimensions(inputTexture);
    
    if (global_id.x >= dims.x || global_id.y >= dims.y) {
        return;
    }
    
    let coord = vec2<i32>(global_id.xy);
    let color = textureLoad(inputTexture, coord, 0);
    
    // 转换到 HSL
    var hsl = rgb2hsl(color.rgb);
    
    // 旋转色相
    hsl.x = fract(hsl.x + params.intensity / 360.0);
    
    // 转回 RGB
    let result = hsl2rgb(hsl);
    
    textureStore(outputTexture, coord, vec4<f32>(result, color.a));
}

