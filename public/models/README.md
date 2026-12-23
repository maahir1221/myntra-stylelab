# 3D Fashion Mannequin Assets

Place your licensed, full-body humanoid 3D showroom mannequin here:

```
public/models/fashion-mannequin.glb
```

## Expected Specification
- **Format:** Binary glTF (`.glb`)
- **Structure:** Continuous humanoid mesh (head, neck, torso, relaxed arms, 5-finger hands, legs, grounded feet) with smooth normals
- **Material:** Matte ivory / soft neutral porcelain PBR material (avoid pure emissive white)
- **Scale/Orientation:** Y-up, facing `+Z` (the viewer auto-scales to `1.80 m` height and grounds `min.y` flush onto the circular display pedestal)
- **License:** Commercial/hackathon use permitted with attribution recorded here

## Status
No `.glb` model file is currently present in the repository. Until one is added, `components/studio/FashionMannequin3D.tsx` automatically renders a clearly labelled **temporary sculpted porcelain mannequin** and keeps selected 2D product photographs separated in the garment preview strip.
