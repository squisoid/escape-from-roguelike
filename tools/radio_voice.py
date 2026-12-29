"""Эффект рации для озвучки: чистый WAV → voice/<имя>.mp3.
Запуск: python3 tools/radio_voice.py вход.wav выход.mp3
Срез до полосы рации, компрессор, лёгкий перегруз, шум эфира под голосом и щелчки кнопки в начале и в конце."""
import subprocess, sys

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))

def radio(src, dst):
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB'
    clean = dst + '.tmp.wav'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', f'{trim},areverse,{trim},areverse,aresample=44100', '-ac', '1', clean])
    L = dur(clean) + 0.5
    f = (f'[0]adelay=180,apad,atrim=0:{L},highpass=f=380:p=2,highpass=f=380,lowpass=f=3000:p=2,lowpass=f=3400,'
         'acompressor=threshold=-24dB:ratio=6:attack=4:release=90:makeup=6,volume=2.2,asoftclip=type=tanh,'
         'equalizer=f=1700:t=q:w=1:g=4[v];'
         f'[1]atrim=0:{L},highpass=f=700,lowpass=f=3200,volume=0.10[n];'
         "[2]atrim=0:0.05,highpass=f=1200,volume=0.5,afade=t=out:d=0.05,asplit[a][b0];"
         f'[b0]adelay={int((L - 0.08) * 1000)}[b];'
         '[v][n][a][b]amix=inputs=4:normalize=0:duration=longest,loudnorm=I=-17:TP=-1.5,aresample=44100[o]')
    noise = 'anoisesrc=r=44100:c=pink:a=0.6'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', clean, '-f', 'lavfi', '-i', noise, '-f', 'lavfi', '-i', noise,
        '-filter_complex', f, '-map', '[o]', '-t', str(L), '-ac', '1', '-b:a', '80k', dst])
    subprocess.check_call(['rm', clean])

if __name__ == '__main__': radio(*sys.argv[1:3])
