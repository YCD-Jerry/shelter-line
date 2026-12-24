# score.mid (printed score as MIDI) -> score_notes.json: [start, pitch, end] in quarter notes
import json
import pretty_midi

SHIFT = 3  # this MIDI is written in C, the recording is in E flat
p = pretty_midi.PrettyMIDI('score.mid')
N = sorted((p.time_to_tick(n.start) / p.resolution, n.pitch + SHIFT, p.time_to_tick(n.end) / p.resolution)
           for i in p.instruments for n in i.notes)
json.dump(N, open('score_notes.json', 'w'))
