# Troubleshooting Redux Actions Issue

## Current Error
"Actions must be plain objects. Instead, the actual type was: 'undefined'"

## Debugging Steps

### 1. Check Console Output
Open browser console and look for these debug messages:
- "VoiceInterface voiceSlice:" - Check if `actions` is undefined
- "VoiceInterface actions:" - Check which specific actions are undefined

### 2. Verify the voiceSlice is properly created
The voiceSlice should have:
- `name` property
- `reducer` function
- `actions` object with all action creators

### 3. Common Issues

#### Issue A: voiceSlice.actions is undefined
**Cause**: The createSlice is not working properly or the slice is not exported correctly
**Solution**: Check if voiceSlice is actually the slice object and not the reducer

#### Issue B: Specific actions are undefined
**Cause**: Actions might not be defined in the reducers object
**Solution**: Verify all actions are defined in the createSlice reducers

### 4. Quick Fix

If debugging shows `voiceSlice.actions` is undefined, the voiceSlice might be exporting just the reducer instead of the slice.

Check `frontend/src/store/slices/voiceSlice.js` - the last line should be:
```javascript
export default voiceSlice
```

NOT:
```javascript
export default voiceSlice.reducer
```

### 5. Manual Action Creation (Temporary Workaround)

If all else fails, you can manually create actions:
```javascript
const setRecording = (payload) => ({ 
  type: 'voice/setRecording', 
  payload 
})
```

Then update the reducer to handle these action types.