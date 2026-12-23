# 새 친구 한 마리만 빨리 굽기 (섬은 그대로 두고 모양·색을 다듬을 때)
#   blender -b --factory-startup --python pet.py -- <결과 폴더> <이름>   →  <결과 폴더>/pet_<이름>_raw.glb
#   멀리 서 있는 가벼운 모양은 island.glb 안에 있으니, 다 다듬은 뒤에는 build.py 도 한 번 돌린다
import bpy, os, sys, time
OUT, NAME = sys.argv[sys.argv.index('--') + 1:][:2]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
import friends
t = time.time(); friends.export(friends.MADE[NAME](), os.path.join(OUT, f'pet_{NAME}_raw.glb')); print('PET', NAME, round(time.time() - t, 1), 's')
